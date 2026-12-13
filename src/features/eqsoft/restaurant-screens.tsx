// NUEVO ARCHIVO: módulo de restaurante (prototipo). Mesas → pedido → cocina → cobro y factura simulada.
import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, Trash2, Send, ChefHat, CheckCircle2, Receipt, Inbox, Armchair, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "./page";
import { ToneButton, type Tone } from "./data-screen";
import { useEqsoft } from "./store";
import { useAuth } from "./auth";
import {
  money,
  isProductActive,
  isRestaurantDish, // NUEVO: solo platos del restaurante
  openCashSession,
  openOrderOf,
  addRestaurantTable,
  setRestaurantTableStatus,
  removeRestaurantTable,
  openRestaurantOrder,
  addOrderItem,
  removeOrderItem,
  sendOrderToKitchen,
  markOrderReady,
  cancelRestaurantOrder,
  restaurantTotals,
  billRestaurantOrder,
  PAYMENT_METHODS,
  type AppData,
  type PaymentMethod,
  type RestaurantOrder,
} from "./model";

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

// Aplica una acción sobre los datos y muestra el resultado o el motivo del rechazo.
function useApply() {
  const { data, setData } = useEqsoft();
  return (action: (d: AppData) => AppData, ok?: string) => {
    try {
      setData(action(data));
      if (ok) toast.success(ok);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo completar la acción.");
      return false;
    }
  };
}

const estadoTone: Record<RestaurantOrder["status"], string> = {
  Borrador: "text-muted-foreground",
  "En preparación": "text-orange-600",
  Listo: "text-green-700",
  Facturado: "text-foreground",
  Cancelado: "text-red-600", // NUEVO
};

/* ------------------------------------------------------------------ */
/* Restaurante → Mesas                                                 */
/* ------------------------------------------------------------------ */

export function RestaurantTables() {
  const { data } = useEqsoft();
  const apply = useApply();
  const [name, setName] = useState("");

  const occupied = data.restaurantTables.filter((t) => t.status === "Ocupada").length;

  return (
    <>
      <PageHeader title="Mesas" subtitle="Crea las mesas del local y controla su estado" />
      <div className="kpi-grid">
        <Kpi tone="blue" value={String(data.restaurantTables.length)} label="Mesas" icon={<Armchair />} />
        <Kpi tone="orange" value={String(occupied)} label="Ocupadas" icon={<Armchair />} />
        <Kpi tone="green" value={String(data.restaurantTables.length - occupied)} label="Libres" icon={<Armchair />} />
      </div>

      <section className="panel p-4 flex flex-wrap items-end gap-3">
        <label className="text-xs font-medium grid gap-2">
          Nueva mesa
          <Input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="Ej. Terraza 1" />
        </label>
        <Button
          onClick={() => {
            if (apply((d) => addRestaurantTable(d, name), "Mesa creada")) setName("");
          }}
          disabled={!name.trim()}
        >
          <Plus /> Crear mesa
        </Button>
      </section>

      <section className="panel p-4">
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {data.restaurantTables.map((t) => {
            const order = openOrderOf(data, t.id);
            return (
              <article key={t.id} className="rounded-lg border p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <strong>{t.name}</strong>
                  <span className={`status ${t.status === "Ocupada" ? "warning" : ""}`}>{t.status}</span>
                </div>
                {order && <p className="text-xs text-muted-foreground">Pedido {order.number} · {order.status}</p>}
                <div className="flex flex-wrap gap-2">
                  {t.status === "Libre" ? (
                    <Button size="sm" variant="outline" onClick={() => apply((d) => setRestaurantTableStatus(d, t.id, "Ocupada"), `${t.name} ocupada`)}>
                      Marcar ocupada
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!!order}
                      onClick={() => apply((d) => setRestaurantTableStatus(d, t.id, "Libre"), `${t.name} libre`)}
                    >
                      Marcar libre
                    </Button>
                  )}
                  {order && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive"
                      onClick={() => {
                        // NUEVO: libera la mesa cancelando el pedido sin facturar.
                        if (!window.confirm(`Se cancelará el pedido ${order.number} y ${t.name} quedará libre. ¿Continuar?`)) return;
                        apply((d) => cancelRestaurantOrder(d, order.id), `${t.name} liberada · pedido ${order.number} cancelado`);
                      }}
                    >
                      Cancelar pedido y liberar
                    </Button>
                  )}
                  <Button
                    size="icon"
                    className="tone-red border-0 h-8 w-8"
                    aria-label={`Eliminar ${t.name}`}
                    disabled={!!order}
                    onClick={() => apply((d) => removeRestaurantTable(d, t.id), "Mesa eliminada")}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
        {!data.restaurantTables.length && (
          <div className="empty-state">
            <Inbox />
            <h3>No hay mesas</h3>
          </div>
        )}
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Restaurante → Pedidos (mesero)                                      */
/* ------------------------------------------------------------------ */

export function RestaurantOrders() {
  const { data } = useEqsoft();
  const { user } = useAuth();
  const apply = useApply();
  const [tableId, setTableId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");

  const table = data.restaurantTables.find((t) => t.id === (tableId || data.restaurantTables[0]?.id));
  const order = table ? openOrderOf(data, table.id) : undefined;
  const editable = order?.status === "Borrador";
  const dishes = data.products.filter((p) => p.stock > 0 && isProductActive(p) && isRestaurantDish(p)); // NUEVO: solo comidas
  const totals = order ? restaurantTotals(order.items, 0) : null;

  const addDish = () => {
    if (!order) return;
    if (apply((d) => addOrderItem(d, order.id, productId, Number(quantity)))) setQuantity("1");
  };

  return (
    <>
      <PageHeader title="Pedidos" subtitle="Registra los platos de cada mesa y envíalos a cocina" />

      <section className="panel p-4 flex flex-wrap items-end gap-3">
        <label className="text-xs font-medium grid gap-2">
          Mesa
          <select className="native-select" value={table?.id ?? ""} onChange={(e) => setTableId(e.target.value)}>
            {data.restaurantTables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} · {t.status}
              </option>
            ))}
          </select>
        </label>
        {table && !order && (
          <Button onClick={() => apply((d) => openRestaurantOrder(d, table.id, user?.name ?? ""), `Pedido abierto en ${table.name}`)}>
            <Plus /> Abrir pedido
          </Button>
        )}
        {!data.restaurantTables.length && <p className="text-sm">Crea primero las mesas en Restaurante · Mesas.</p>}
      </section>

      {order ? (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>
                {table?.name} · {order.number}
              </h2>
              <p>
                Atiende {order.waiter} · <span className={estadoTone[order.status]}>{order.status}</span>
              </p>
            </div>
          </div>

          {editable && (
            <div className="p-4 flex flex-wrap items-end gap-3">
              <label className="text-xs font-medium grid gap-2">
                Plato
                <select className="native-select" value={productId} onChange={(e) => setProductId(e.target.value)}>
                  <option value="">Selecciona un plato</option>
                  {dishes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {money(p.price)} (disp. {p.stock})
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-medium grid gap-2">
                Cantidad
                <Input type="number" min={1} step={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
              </label>
              <Button variant="outline" onClick={addDish} disabled={!productId}>
                <Plus /> Agregar plato
              </Button>
            </div>
          )}

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  {editable && <th>Quitar</th>}
                  <th>Plato</th>
                  <th>Cantidad</th>
                  <th>Precio</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((i) => (
                  <tr key={i.productId}>
                    {editable && (
                      <td>
                        <Button
                          size="icon"
                          className="tone-red border-0 h-7 w-7"
                          aria-label={`Quitar ${i.name}`}
                          onClick={() => apply((d) => removeOrderItem(d, order.id, i.productId))}
                        >
                          <X />
                        </Button>
                      </td>
                    )}
                    <td>{i.name}</td>
                    <td>{i.quantity}</td>
                    <td>{money(i.price)}</td>
                    <td>{money(i.price * i.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!order.items.length && (
            <div className="empty-state">
              <Inbox />
              <h3>El pedido no tiene platos</h3>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="text-sm">
              Subtotal estimado <b>{money(totals?.subtotal ?? 0)}</b> · el total final se calcula al cobrar (IVA 15%).
            </p>
            {editable && (
              <div className="form-actions">
                <Button variant="outline" onClick={() => apply((d) => cancelRestaurantOrder(d, order.id), "Pedido cancelado")}>
                  Cancelar pedido
                </Button>
                <Button
                  onClick={() => apply((d) => sendOrderToKitchen(d, order.id), "Pedido enviado a cocina")}
                  disabled={!order.items.length}
                >
                  <Send /> Enviar a cocina
                </Button>
              </div>
            )}
          </div>
        </section>
      ) : (
        table && (
          <section className="panel">
            <div className="empty-state">
              <Armchair />
              <h3>{table.name} no tiene pedido abierto</h3>
              <p>Abre un pedido para empezar a registrar platos.</p>
            </div>
          </section>
        )
      )}

      <OrdersList orders={data.restaurantOrders} tables={data.restaurantTables} />
    </>
  );
}

function OrdersList({ orders, tables }: { orders: RestaurantOrder[]; tables: { id: string; name: string }[] }) {
  const tableName = (id: string) => tables.find((t) => t.id === id)?.name ?? "—";
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Pedidos del día</h2>
          <p>Historial de pedidos del restaurante</p>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Mesa</th>
              <th>Mesero</th>
              <th>Platos</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.number}</td>
                <td>{tableName(o.tableId)}</td>
                <td>{o.waiter}</td>
                <td>{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                <td className={estadoTone[o.status]}>{o.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!orders.length && (
        <div className="empty-state">
          <Inbox />
          <h3>Aún no hay pedidos</h3>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Restaurante → Cocina                                                */
/* ------------------------------------------------------------------ */

export function RestaurantKitchen() {
  const { data } = useEqsoft();
  const apply = useApply();
  const preparing = data.restaurantOrders.filter((o) => o.status === "En preparación");
  const ready = data.restaurantOrders.filter((o) => o.status === "Listo");
  const tableName = (id: string) => data.restaurantTables.find((t) => t.id === id)?.name ?? "—";

  const Card = ({ o, action }: { o: RestaurantOrder; action?: ReactNode }) => (
    <article className="rounded-lg border p-3 space-y-2">
      <div className="flex items-center justify-between">
        <strong>
          {tableName(o.tableId)} · {o.number}
        </strong>
        <span className="text-xs text-muted-foreground">{o.waiter}</span>
      </div>
      <ul className="text-sm space-y-1">
        {o.items.map((i) => (
          <li key={i.productId}>
            {i.quantity} × {i.name}
          </li>
        ))}
      </ul>
      {action}
    </article>
  );

  return (
    <>
      <PageHeader title="Cocina" subtitle="Pedidos enviados por los meseros" />
      <div className="kpi-grid">
        <Kpi tone="orange" value={String(preparing.length)} label="En preparación" icon={<ChefHat />} />
        <Kpi tone="green" value={String(ready.length)} label="Listos para servir o cobrar" icon={<CheckCircle2 />} />
      </div>
      <section className="panel p-4">
        <h2 className="mb-3 font-semibold">En preparación</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {preparing.map((o) => (
            <Card
              key={o.id}
              o={o}
              action={
                <Button size="sm" className="tone-green border-0" onClick={() => apply((d) => markOrderReady(d, o.id), `${o.number} listo`)}>
                  <CheckCircle2 /> Marcar listo
                </Button>
              }
            />
          ))}
        </div>
        {!preparing.length && (
          <div className="empty-state">
            <Inbox />
            <h3>No hay pedidos en cocina</h3>
          </div>
        )}
      </section>
      {ready.length > 0 && (
        <section className="panel p-4">
          <h2 className="mb-3 font-semibold">Listos</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ready.map((o) => (
              <Card key={o.id} o={o} action={<p className="text-xs text-muted-foreground">Pendiente de cobro en Restaurante · Cobrar</p>} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Restaurante → Cobrar (cajero)                                       */
/* ------------------------------------------------------------------ */

export function RestaurantBilling() {
  const { data, setData } = useEqsoft();
  const { user } = useAuth();
  const [orderId, setOrderId] = useState("");
  const [discount, setDiscount] = useState("0");
  const [method, setMethod] = useState<PaymentMethod>("Efectivo");
  const [customer, setCustomer] = useState("");

  const billable = data.restaurantOrders.filter((o) => o.status === "En preparación" || o.status === "Listo");
  const order = billable.find((o) => o.id === (orderId || billable[0]?.id));
  const session = openCashSession(data);
  const pct = Number(discount) || 0;
  const totals = order ? restaurantTotals(order.items, pct) : null;
  const tableName = (id: string) => data.restaurantTables.find((t) => t.id === id)?.name ?? "—";

  const bill = () => {
    if (!order) return;
    try {
      const next = billRestaurantOrder(data, order.id, {
        discountPct: pct,
        paymentMethod: method,
        customer,
        seller: user?.name ?? "",
      });
      const invoice = next.invoices[0];
      setData(next);
      setDiscount("0");
      setCustomer("");
      toast.success(`Factura ${invoice?.number ?? ""} emitida (simulada)`, {
        description: `Total ${money(invoice?.total ?? 0)} · ${tableName(order.tableId)} liberada.`,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo cobrar la mesa.");
    }
  };

  return (
    <>
      <PageHeader title="Cobrar mesa" subtitle="Cierra la cuenta, aplica descuento y factura en la caja abierta" />

      {!session && (
        <div className="receipt" role="status">
          <strong>No hay caja abierta</strong>
          <p>
            Abre una caja en{" "}
            <Link to="/modulo/$slug" params={{ slug: "ventas-apertura" }} className="underline">
              Ventas · Apertura
            </Link>{" "}
            para cobrar.
          </p>
        </div>
      )}

      {!billable.length ? (
        <section className="panel">
          <div className="empty-state">
            <Receipt />
            <h3>No hay mesas por cobrar</h3>
            <p>Los pedidos aparecen aquí cuando cocina los envía o los marca listos.</p>
          </div>
        </section>
      ) : (
        <section className="panel p-4 grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <label className="text-xs font-medium grid gap-2">
              Pedido a cobrar
              <select className="native-select" value={order?.id ?? ""} onChange={(e) => setOrderId(e.target.value)}>
                {billable.map((o) => (
                  <option key={o.id} value={o.id}>
                    {tableName(o.tableId)} · {o.number} · {o.status}
                  </option>
                ))}
              </select>
            </label>
            {order && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Plato</th>
                    <th>Cant.</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((i) => (
                    <tr key={i.productId}>
                      <td>{i.name}</td>
                      <td>{i.quantity}</td>
                      <td>{money(i.price * i.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="space-y-4">
            <label className="text-xs font-medium grid gap-2">
              Descuento (%)
              <Input type="number" min={0} max={100} step="0.5" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            </label>
            <label className="text-xs font-medium grid gap-2">
              Forma de pago
              <select className="native-select" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium grid gap-2">
              Cliente (opcional)
              <Input value={customer} maxLength={120} placeholder="Consumidor final" onChange={(e) => setCustomer(e.target.value)} />
            </label>

            {totals && (
              <dl className="text-sm space-y-1 rounded-lg border p-3">
                <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(totals.subtotal)}</dd></div>
                <div className="flex justify-between"><dt>Descuento</dt><dd>- {money(totals.discount)}</dd></div>
                <div className="flex justify-between"><dt>IVA 15%</dt><dd>{money(totals.tax)}</dd></div>
                <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{money(totals.total)}</dd></div>
              </dl>
            )}

            <Button className="w-full" onClick={bill} disabled={!order || !session || order.status === "Borrador"}>
              <Receipt /> Cobrar y facturar
            </Button>
            <p className="text-xs text-muted-foreground">
              Al facturar se descuenta el stock de los platos y la mesa queda libre. La factura es simulada, no se envía al SRI.
            </p>
          </div>
        </section>
      )}
    </>
  );
}

export const restaurantConnectedScreens: Record<string, () => ReactNode> = {
  "restaurante-mesas": RestaurantTables,
  "restaurante-pedidos": RestaurantOrders,
  "restaurante-cocina": RestaurantKitchen,
  "restaurante-cobrar": RestaurantBilling,
};
