import { useState, type FormEvent } from "react";
import { Package, Plus, Search, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useEqsoft } from "./store";
import { money, type Product } from "./model";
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
export function Products() {
  const { data, setData, ready } = useEqsoft();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("Todas");
  const filtered = data.products.filter(
    (p) =>
      `${p.name} ${p.code}`.toLowerCase().includes(query.toLowerCase()) &&
      (category === "Todas" || p.category === category),
  );
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const code = String(form.get("code")).trim();
    const name = String(form.get("name")).trim();
    const stock = Number(form.get("stock"));
    const price = Number(form.get("price"));
    if (
      !code ||
      !name ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      toast.error("Revisa el nombre, código, stock y precio.");
      return;
    }
    if (data.products.some((p) => p.code.toLowerCase() === code.toLowerCase())) {
      toast.error("Ya existe un producto con ese código.");
      return;
    }
    const product: Product = {
      id: crypto.randomUUID(),
      code,
      name,
      stock,
      price,
      category: String(form.get("category")).trim() || "General",
    };
    setData((prev) => ({ ...prev, products: [...prev.products, product] }));
    setOpen(false);
    toast.success("Producto creado correctamente");
  };
  return (
    <>
      <PageHeader
        title="Productos"
        subtitle="Tu inventario organizado, siempre al día."
        actions={
          <Button onClick={() => setOpen(true)} disabled={!ready}>
            <Plus />
            Nuevo producto
          </Button>
        }
      />
      <div className="report-grid">
        <section className="panel report-stat">
          <p>Productos registrados</p>
          <strong>{data.products.length}</strong>
        </section>
        <section className="panel report-stat">
          <p>Unidades en inventario</p>
          <strong>{data.products.reduce((s, p) => s + p.stock, 0)}</strong>
        </section>
        <section className="panel report-stat">
          <p>Valor del inventario</p>
          <strong>{money(data.products.reduce((s, p) => s + p.stock * p.price, 0))}</strong>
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
              {[...new Set(data.products.map((p) => p.category))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadFile(
                  "productos.csv",
                  "Código,Nombre,Categoría,Stock,Precio\n" +
                    filtered
                      .map((p) => [p.code, p.name, p.category, p.stock, p.price].map(csv).join(","))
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
                <th>Código</th>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Stock</th>
                <th>Precio</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="text-muted-foreground">{p.code}</td>
                  <td className="font-medium">{p.name}</td>
                  <td>{p.category}</td>
                  <td>{p.stock} uds.</td>
                  <td className="font-semibold">{money(p.price)}</td>
                  <td>
                    <span className={`status ${p.stock <= 5 ? "warning" : ""}`}>
                      <span className="status-dot" />
                      {p.stock === 0 ? "Agotado" : p.stock <= 5 ? "Stock bajo" : "Disponible"}
                    </span>
                  </td>
                </tr>
              ))}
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
          <DialogTitle>Crear nuevo producto</DialogTitle>
          <DialogDescription>Completa los datos para agregarlo a tu inventario.</DialogDescription>
          <form onSubmit={submit}>
            <div className="form-grid">
              <label>
                Código
                <Input name="code" required placeholder="PRD-006" maxLength={30} />
              </label>
              <label>
                Categoría
                <Input name="category" placeholder="General" maxLength={50} />
              </label>
              <label className="wide">
                Nombre del producto
                <Input name="name" required maxLength={120} placeholder="Nombre del producto" />
              </label>
              <label>
                Stock inicial
                <Input name="stock" type="number" min="0" step="1" required defaultValue="0" />
              </label>
              <label>
                Precio sin IVA ($)
                <Input name="price" type="number" min="0" step="0.01" required placeholder="0.00" />
              </label>
            </div>
            <div className="form-actions">
              <Button variant="outline" type="button" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">
                <Plus />
                Guardar producto
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
