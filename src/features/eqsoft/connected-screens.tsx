import { activeInvoices } from "./model"; // NUEVO
// NUEVO ARCHIVO: pantallas que dependen de datos de otros módulos.
//  - Compras (facturas): registra compras, suma stock en Almacén y crea cuentas por pagar.
//  - Tesorería (cuentas por pagar): lee las compras pendientes y permite marcarlas como pagadas.
//  - Configuración (vendedores): sale de las cuentas de usuario y muestra las ventas de cada uno.
//  - Configuración (usuarios): gestión de cuentas y permisos (solo administrador).
import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, FileText, Inbox, Wallet, CheckCircle2, Trash2, Users, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "./page";
import { ToneButton, type Tone } from "./data-screen";
import { expenseConnectedScreens } from "./expenses-screens"; // NUEVO
import { restaurantConnectedScreens } from "./restaurant-screens"; // NUEVO
import { useEqsoft } from "./store";
import { money, payPurchase, registerPurchase, annulPurchase, type PurchaseLine } from "./model";
import { useAuth, ROLE_INFO } from "./auth";
import { UsersScreen } from "./users-screens";
import { cashConnectedScreens } from "./cash-screens"; // NUEVO
import { modulesConnectedScreens } from "./modules-screens"; // NUEVO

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

const fechaCorta = (iso: string) => new Date(iso).toLocaleDateString("es-EC");

/* ------------------------------------------------------------------ */
/* Compras → Facturas de compra (suman stock y generan cuentas por pagar) */
/* ------------------------------------------------------------------ */

function ComprasFacturas() {
  const { data, setData } = useEqsoft();
  const [open, setOpen] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [cost, setCost] = useState("");
  const [draft, setDraft] = useState<PurchaseLine[]>([]);

  const productName = (id: string) => data.products.find((p) => p.id === id)?.name ?? "—";
  const draftSubtotal = draft.reduce((s, l) => s + l.cost * l.quantity, 0);
  const pendingCount = data.purchases.filter((p) => p.status === "Pendiente").length;
  // NUEVO: las compras anuladas no cuentan en el total comprado
  const purchased = data.purchases.filter((p) => p.status !== "Anulada").reduce((s, p) => s + p.total, 0);

  const addLine = () => {
    const qty = Number(quantity);
    if (!productId) {
      toast.error("Selecciona un producto.");
      return;
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      toast.error("La cantidad debe ser un entero positivo.");
      return;
    }
    if (cost === "" || !Number.isFinite(Number(cost)) || Number(cost) < 0) {
      toast.error("Ingresa el costo unitario.");
      return;
    }
    setDraft((prev) => [...prev, { productId, quantity: qty, cost: Number(cost) }]);
    setProductId("");
    setQuantity("1");
    setCost("");
  };

  const save = () => {
    try {
      setData(registerPurchase(data, supplierId, draft));
      setDraft([]);
      setSupplierId("");
      setOpen(false);
      toast.success("Compra registrada", {
        description: "El stock de Almacén se actualizó y la factura quedó pendiente de pago.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo registrar la compra.");
    }
  };

  // NUEVO: anula la compra y retira su stock; no se puede si ya se vendieron esas unidades.
  const annul = (id: string, number: string) => {
    try {
      setData(annulPurchase(data, id));
      toast.success(`Compra ${number} anulada`, { description: "El stock se ajustó y la compra salió de las cuentas por pagar." });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo anular la compra.");
    }
  };

  return (
    <>
      <PageHeader
        title="Facturas de Compra"
        subtitle="Cada compra suma stock a Almacén y genera una cuenta por pagar"
        actions={
          <ToneButton tone="blue" onClick={() => setOpen((v) => !v)}>
            {open ? "Cerrar registro" : "+ Nueva factura"}
          </ToneButton>
        }
      />

      <div className="kpi-grid">
        <Kpi tone="blue" value={money(purchased)} label="Total comprado" icon={<FileText />} />
        <Kpi tone="red" value={String(pendingCount)} label="Facturas pendientes de pago" icon={<Inbox />} />
      </div>

      {open && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Registrar compra</h2>
              <p>Los productos se suman al stock al guardar</p>
            </div>
            <ShoppingCart className="text-primary" size={20} />
          </div>
          <div className="p-4 space-y-4">
            <label className="text-xs font-medium grid gap-2">
              Proveedor
              <select className="native-select" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                <option value="">Selecciona un proveedor</option>
                {data.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-wrap items-end gap-3">
              <label className="text-xs font-medium grid gap-2">
                Producto
                <select className="native-select" value={productId} onChange={(e) => setProductId(e.target.value)}>
                  <option value="">Selecciona un producto</option>
                  {data.products
                    .filter((p) => p.active !== false)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (stock {p.stock})
                      </option>
                    ))}
                </select>
              </label>
              <label className="text-xs font-medium grid gap-2">
                Cantidad
                <Input type="number" min={1} step={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
              </label>
              <label className="text-xs font-medium grid gap-2">
                Costo unitario
                <Input type="number" min={0} step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} />
              </label>
              <Button variant="outline" onClick={addLine}>
                <Plus /> Agregar producto
              </Button>
            </div>

            {draft.length > 0 && (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Cantidad</th>
                      <th>Costo</th>
                      <th>Subtotal</th>
                      <th>Quitar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {draft.map((l, i) => (
                      <tr key={i}>
                        <td>{productName(l.productId)}</td>
                        <td>{l.quantity}</td>
                        <td>{money(l.cost)}</td>
                        <td>{money(l.cost * l.quantity)}</td>
                        <td>
                          <Button
                            size="icon"
                            className="tone-red border-0 h-7 w-7"
                            aria-label="Quitar producto de la compra"
                            onClick={() => setDraft((prev) => prev.filter((_, j) => j !== i))}
                          >
                            <Trash2 />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">
                Subtotal {money(draftSubtotal)} · IVA 15% {money(draftSubtotal * 0.15)} · Total{" "}
                <b>{money(draftSubtotal * 1.15)}</b>
              </p>
              <div className="form-actions">
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button onClick={save} disabled={!draft.length || !supplierId}>
                  Registrar compra
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Número</th>
                <th>Proveedor</th>
                <th>Productos</th>
                <th>Subtotal</th>
                <th>IVA</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {data.purchases.map((p) => (
                <tr key={p.id}>
                  <td>{fechaCorta(p.date)}</td>
                  <td>{p.number}</td>
                  <td>{p.supplier}</td>
                  <td>{p.items.reduce((s, i) => s + i.quantity, 0)} uds.</td>
                  <td>{money(p.subtotal)}</td>
                  <td>{money(p.tax)}</td>
                  <td>{money(p.total)}</td>
                  <td>{p.status}</td>
                  <td>
                    {p.status !== "Anulada" && (
                      <Button size="sm" variant="outline" onClick={() => annul(p.id, p.number)} aria-label={`Anular compra ${p.number}`}>
                        Anular
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data.purchases.length && (
          <div className="empty-state">
            <Inbox />
            <h3>No hay facturas de compra</h3>
          </div>
        )}
        <div className="table-foot">
          <span>
            Las facturas pendientes aparecen en{" "}
            <Link to="/modulo/$slug" params={{ slug: "tesoreria-cuentas-por-pagar" }} className="text-primary underline">
              Tesorería · Cuentas por Pagar
            </Link>
          </span>
        </div>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Tesorería → Cuentas por pagar (compras pendientes)                  */
/* ------------------------------------------------------------------ */

function CuentasPorPagar() {
  const { data, setData } = useEqsoft();
  const pending = data.purchases.filter((p) => p.status === "Pendiente");
  const balance = pending.reduce((s, p) => s + p.total, 0);

  const pay = (id: string, number: string) => {
    setData(payPurchase(data, id));
    toast.success(`Factura ${number} pagada`, { description: "Se descontó del saldo por pagar." });
  };

  return (
    <>
      <PageHeader
        title="Cuentas por Pagar"
        subtitle="Facturas de compra pendientes de pago a proveedores"
      />
      <div className="kpi-grid">
        <Kpi tone="red" value={money(balance)} label="Saldo por pagar" icon={<Wallet />} />
        <Kpi tone="orange" value={String(pending.length)} label="Facturas pendientes" icon={<Inbox />} />
      </div>
      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Acción</th>
                <th>Fecha</th>
                <th>Número</th>
                <th>Proveedor</th>
                <th>Total</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.purchases.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.status === "Pendiente" && (
                      <Button
                        size="sm"
                        className="tone-green border-0"
                        onClick={() => pay(p.id, p.number)}
                        aria-label={`Marcar pagada la factura ${p.number}`}
                      >
                        <CheckCircle2 /> Marcar pagada
                      </Button>
                    )}
                  </td>
                  <td>{fechaCorta(p.date)}</td>
                  <td>{p.number}</td>
                  <td>{p.supplier}</td>
                  <td>{money(p.total)}</td>
                  <td>{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data.purchases.length && (
          <div className="empty-state">
            <Inbox />
            <h3>No hay cuentas por pagar</h3>
            <p>
              Registra una compra en{" "}
              <Link to="/modulo/$slug" params={{ slug: "compras-facturas" }} className="text-primary underline">
                Compras · Facturas
              </Link>
            </p>
          </div>
        )}
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Configuración → Vendedores (cuentas de usuario + ventas reales)     */
/* ------------------------------------------------------------------ */

function VendedoresScreen() {
  const { users } = useAuth();
  const { data } = useEqsoft();
  const sellers = users.filter((u) => u.role === "vendedor" || u.role === "administrador");
  const salesOf = (name: string) => activeInvoices(data).filter((i) => i.seller === name);
  const totalSold = sellers.reduce((s, u) => s + salesOf(u.name).reduce((t, i) => t + i.total, 0), 0);

  return (
    <>
      <PageHeader
        title="Vendedores"
        subtitle="Vendedores según sus cuentas de usuario y ventas registradas"
        actions={
          <Button asChild className="tone-green border-0">
            <Link to="/modulo/$slug" params={{ slug: "configuracion-usuarios" }}>
              <Users /> Gestionar usuarios
            </Link>
          </Button>
        }
      />
      <div className="kpi-grid">
        <Kpi tone="blue" value={String(sellers.length)} label="Vendedores" icon={<Users />} />
        <Kpi tone="green" value={money(totalSold)} label="Total vendido" icon={<Wallet />} />
      </div>
      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Nombre</th>
                <th>Rol</th>
                <th>Facturas</th>
                <th>Total vendido</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {sellers.map((u) => {
                const sales = salesOf(u.name);
                return (
                  <tr key={u.id}>
                    <td>{u.username}</td>
                    <td>{u.name}</td>
                    <td>{ROLE_INFO[u.role].label}</td>
                    <td>{sales.length}</td>
                    <td>{money(sales.reduce((s, i) => s + i.total, 0))}</td>
                    <td>{u.active ? "Activo" : "Inactivo"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!sellers.length && (
          <div className="empty-state">
            <Inbox />
            <h3>No hay vendedores</h3>
            <p>Crea un usuario con rol Vendedor / Cajero en Usuarios.</p>
          </div>
        )}
      </section>
    </>
  );
}

// Pantallas que reemplazan la tabla genérica de un módulo cuando dependen de otros datos.
export const connectedScreens: Record<string, () => ReactNode> = {
  "compras-facturas": ComprasFacturas,
  "tesoreria-cuentas-por-pagar": CuentasPorPagar,
  "configuracion-vendedores": VendedoresScreen,
  "configuracion-usuarios": UsersScreen,
  ...cashConnectedScreens, // NUEVO: apertura y cierre de caja
  ...modulesConnectedScreens, // NUEVO: Configuración · Módulos
  ...expenseConnectedScreens, // NUEVO: proveedores, gastos y categorías
  ...restaurantConnectedScreens, // NUEVO: restaurante
};
