import { useState } from "react";
import {
  Search,
  Plus,
  ShoppingCart,
  Trash2,
  FileCheck2,
  Package,
  Minus,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEqsoft } from "./store";
import { useAuth } from "./auth"; // NUEVO
import {
  authorizeInvoice,
  totals,
  money,
  openCashSession,
  isProductActive,
  PAYMENT_METHODS,
  type CartItem,
  type Invoice,
  type PaymentMethod,
} from "./model"; // NUEVO: caja y forma de pago
import { PageHeader } from "./page";
export function Sales() {
  const { data, setData, ready } = useEqsoft();
  const { user } = useAuth(); // NUEVO: vendedor en sesión
  const session = openCashSession(data); // NUEVO: sólo se factura con caja abierta
  const [payment, setPayment] = useState<PaymentMethod>("Efectivo"); // NUEVO
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState("");
  const [receipt, setReceipt] = useState<Invoice | null>(null);
  const filtered = data.products.filter((p) => isProductActive(p) &&
    `${p.name} ${p.code}`.toLowerCase().includes(query.toLowerCase()),
  );
  const [discount, setDiscount] = useState("0"); // NUEVO: descuento en %
  const pct = Number(discount) || 0; // NUEVO
  const amounts = totals(data.products, cart, pct);
  const change = (id: string, quantity: number) => {
    const product = data.products.find((p) => p.id === id);
    if (!product) return;
    if (quantity > product.stock) {
      toast.error(`Solo hay ${product.stock} unidades disponibles.`);
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 0) return;
    setCart((prev) =>
      quantity === 0
        ? prev.filter((i) => i.productId !== id)
        : prev.some((i) => i.productId === id)
          ? prev.map((i) => (i.productId === id ? { ...i, quantity } : i))
          : [...prev, { productId: id, quantity }],
    );
    setReceipt(null);
  };
  const bill = () => {
    if (!session) {
      toast.error("Abre una caja antes de facturar.");
      return;
    }
    try {
      const selected = data.customers.find((c) => c.id === customer);
      const result = authorizeInvoice(data, cart, selected?.name ?? "Consumidor final", user?.name ?? "", {
        paymentMethod: payment,
        cashSessionId: session.id,
        discountPct: pct, // NUEVO
      }); // NUEVO
      setData(result);
      setReceipt(result.invoices[0] ?? null);
      setCart([]);
      setDiscount("0"); // NUEVO
      toast.success("Factura Autorizada (Simulado)", {
        description: "El stock se ha actualizado. No se envió al SRI.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo generar la factura.");
    }
  };
  return (
    <>
      <PageHeader
        title="Facturar"
        subtitle="Una nueva venta, sin complicaciones."
        actions={
          <span className="status">
            <span className="status-dot" />
            Punto de venta · Simulación
          </span>
        }
      />
      {!session && (
        // NUEVO: aviso cuando no hay caja abierta
        <div className="receipt" role="status">
          <strong>No hay caja abierta</strong>
          <p>Abre la caja en Ventas · Apertura para poder facturar.</p>
        </div>
      )}
      {receipt && (
        <div className="receipt" role="status">
          <strong className="flex items-center gap-2">
            <CheckCircle2 size={17} />
            Factura Autorizada (Simulado)
          </strong>
          <p>
            {receipt.number} · {receipt.customer} · Total {money(receipt.total)}
            {receipt.seller ? ` · Vendedor: ${receipt.seller}` : ""} {/* NUEVO */}
          </p>
          <p>El stock se actualizó. Este comprobante no tiene validez tributaria.</p>
        </div>
      )}
      <div className="pos-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Catálogo de productos</h2>
              <p>Precios sin IVA · Stock actualizado</p>
            </div>
            <Package className="text-primary" size={20} />
          </div>
          <div className="table-toolbar">
            <div className="search-field max-w-none">
              <Search />
              <Input
                aria-label="Buscar producto para facturar"
                placeholder="Buscar producto o código…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="pos-products">
            {filtered.map((p) => (
              <article className="pos-product" key={p.id}>
                <span className="text-primary">
                  <Package size={23} />
                </span>
                <h3>{p.name}</h3>
                <small>
                  {p.code} · {p.stock} disponibles
                </small>
                <div className="pos-product-bottom">
                  <strong>{money(p.price)}</strong>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!ready || p.stock === 0}
                    aria-label={`Agregar ${p.name}`}
                    onClick={() =>
                      change(p.id, (cart.find((i) => i.productId === p.id)?.quantity ?? 0) + 1)
                    }
                  >
                    <Plus />
                    Agregar
                  </Button>
                </div>
              </article>
            ))}
          </div>
          {!filtered.length && (
            <div className="empty-state">
              <Search />
              <h3>No se encontraron productos</h3>
            </div>
          )}
        </section>
        <section className="panel self-start">
          <div className="panel-heading">
            <div>
              <h2>Detalle de la venta</h2>
              <p>{cart.length} productos en el carrito</p>
            </div>
            <ShoppingCart size={19} className="text-primary" />
          </div>
          <div className="cart-body">
            <label className="text-xs font-medium">
              Cliente
              <select
                aria-label="Cliente de la factura"
                className="w-full mt-2 border rounded-md p-2 text-xs bg-card"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
              >
                <option value="">Consumidor final</option>
                {data.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium">
              Forma de pago
              <select
                aria-label="Forma de pago"
                className="w-full mt-2 border rounded-md p-2 text-xs bg-card"
                value={payment}
                onChange={(e) => setPayment(e.target.value as PaymentMethod)}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium">
              Descuento (%)
              <Input
                type="number"
                min={0}
                max={100}
                step="0.5"
                aria-label="Descuento en porcentaje"
                className="mt-2"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
              />
            </label>
            {!cart.length ? (
              <div className="empty-state">
                <ShoppingCart size={31} />
                <h3>Tu carrito está vacío</h3>
                <p>Selecciona los productos de esta venta.</p>
              </div>
            ) : (
              cart.map((item) => {
                const p = data.products.find((p) => p.id === item.productId);
                if (!p) return null;
                return (
                  <div className="cart-row" key={item.productId}>
                    <div className="flex-1 min-w-0">
                      <h3>{p.name}</h3>
                      <p>
                        {money(p.price)} × {item.quantity} = {money(p.price * item.quantity)}
                      </p>
                    </div>
                    <div className="quantity">
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Reducir cantidad"
                        aria-label={`Reducir ${p.name}`}
                        onClick={() => change(p.id, item.quantity - 1)}
                      >
                        <Minus />
                      </Button>
                      <Input
                        aria-label={`Cantidad ${p.name}`}
                        type="number"
                        min="1"
                        max={p.stock}
                        step="1"
                        value={item.quantity}
                        onChange={(e) => change(p.id, Number(e.target.value))}
                      />
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Aumentar cantidad"
                        aria-label={`Aumentar ${p.name}`}
                        onClick={() => change(p.id, item.quantity + 1)}
                      >
                        <Plus />
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      title="Quitar producto"
                      aria-label={`Quitar ${p.name}`}
                      onClick={() => change(p.id, 0)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                );
              })
            )}
            <div className="cart-totals">
              <div>
                <span className="text-muted-foreground">Subtotal</span>
                <span>{money(amounts.subtotal)}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Descuento ({pct}%)</span>
                <span>- {money(amounts.discount)}</span>
              </div>
              <div>
                <span className="text-muted-foreground">IVA</span>
                <span>{money(amounts.tax)}</span>
              </div>
              <div className="grand-total">
                <span>Total</span>
                <span className="text-primary">{money(amounts.total)}</span>
              </div>
            </div>
            <Button
              className="w-full mt-3"
              size="lg"
              disabled={!ready || !cart.length || !session}
              onClick={bill}
            >
              <FileCheck2 />
              Facturar
            </Button>
            <p className="text-center text-[10px] text-muted-foreground mt-3">
              Comprobante simulado · Sin envío al SRI
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
