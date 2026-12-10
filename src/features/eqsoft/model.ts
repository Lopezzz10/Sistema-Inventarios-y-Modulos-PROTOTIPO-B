export interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  stock: number;
  price: number;
}
export interface Customer {
  id: string;
  name: string;
  document: string;
  email: string;
  phone: string;
  city?: string;
}
export interface CartItem {
  productId: string;
  quantity: number;
}
export interface Invoice {
  id: string;
  number: string;
  date: string;
  customer: string;
  seller?: string; // NUEVO: usuario en sesión que emitió la factura
  paymentMethod?: PaymentMethod; // NUEVO
  cashSessionId?: string; // NUEVO: caja abierta en la que se cobró
  items: { name: string; quantity: number; price: number }[];
  subtotal: number;
  tax: number;
  total: number;
}
// NUEVO: forma de pago de una factura.
export type PaymentMethod = "Efectivo" | "Tarjeta" | "Transferencia";
export const PAYMENT_METHODS: PaymentMethod[] = ["Efectivo", "Tarjeta", "Transferencia"];

// NUEVO: turno de caja. Sólo puede haber una caja abierta a la vez.
export interface CashSession {
  id: string;
  number: string;
  openedAt: string;
  openedBy: string;
  openingAmount: number;
  status: "Abierta" | "Cerrada";
  closedAt?: string;
  closedBy?: string;
  expectedAmount?: number;
  countedAmount?: number;
  difference?: number;
}

// NUEVO: compras a proveedores. Suman stock y generan una cuenta por pagar.
export interface PurchaseItem {
  productId: string;
  name: string;
  quantity: number;
  cost: number;
}

export interface Purchase {
  id: string;
  number: string;
  date: string;
  supplier: string;
  items: PurchaseItem[];
  subtotal: number;
  tax: number;
  total: number;
  status: "Pendiente" | "Pagada";
}

export interface PurchaseLine {
  productId: string;
  quantity: number;
  cost: number;
}

export interface AppData {
  products: Product[];
  customers: Customer[];
  invoices: Invoice[];
  purchases: Purchase[]; // NUEVO
  cashSessions: CashSession[]; // NUEVO
}
export const initialData: AppData = {
  products: [
    {
      id: "p1",
      code: "PRD-001",
      name: "Laptop Lenovo ThinkPad E14",
      category: "Computación",
      stock: 12,
      price: 850,
    },
    {
      id: "p2",
      code: "PRD-002",
      name: "Mouse inalámbrico Logitech M185",
      category: "Accesorios",
      stock: 48,
      price: 18.5,
    },
    {
      id: "p3",
      code: "PRD-003",
      name: "Monitor Samsung 24 pulgadas",
      category: "Computación",
      stock: 8,
      price: 189.9,
    },
    {
      id: "p4",
      code: "PRD-004",
      name: "Teclado mecánico Redragon K552",
      category: "Accesorios",
      stock: 24,
      price: 45,
    },
    {
      id: "p5",
      code: "PRD-005",
      name: "Impresora Epson EcoTank L3250",
      category: "Impresión",
      stock: 5,
      price: 275,
    },
    { id: "p6", code: "PRD-006", name: "Disco SSD Kingston 480GB", category: "Componentes", stock: 30, price: 42 },
    { id: "p7", code: "PRD-007", name: "Memoria RAM DDR4 8GB", category: "Componentes", stock: 35, price: 28 },
    { id: "p8", code: "PRD-008", name: "Audífonos Logitech H390", category: "Accesorios", stock: 18, price: 34.9 },
    { id: "p9", code: "PRD-009", name: "Router TP-Link Archer C6", category: "Redes", stock: 10, price: 52 },
    { id: "p10", code: "PRD-010", name: "Cable de red Cat6 3m", category: "Redes", stock: 100, price: 4.5 },
    { id: "p11", code: "PRD-011", name: "Tóner HP 105A", category: "Impresión", stock: 3, price: 61 },
    { id: "p12", code: "PRD-012", name: "UPS Forza 750VA", category: "Energía", stock: 0, price: 68 },
  ],
  customers: [
    {
      id: "c1",
      name: "María Fernanda López",
      document: "1712345678",
      email: "maria.lopez@example.com",
      phone: "0991234567",
    },
    {
      id: "c2",
      name: "Comercial Andina S.A.",
      document: "1792345678001",
      email: "compras@andina.example",
      phone: "022345678",
    },
    { id: "c3", name: "Juan Pablo Cevallos", document: "1723456789", email: "cliente3@example.com", phone: "0990000003", city: "Quito" },
    { id: "c4", name: "Ana Lucía Rivera", document: "1004567890", email: "cliente4@example.com", phone: "0990000004", city: "Ibarra" },
    { id: "c5", name: "Ferretería El Tornillo", document: "1791234567001", email: "cliente5@example.com", phone: "0990000005", city: "Quito" },
    { id: "c6", name: "Diego Salazar", document: "0102345678", email: "cliente6@example.com", phone: "0990000006", city: "Cuenca" },
    { id: "c7", name: "Unidad Educativa Horizonte", document: "1798765432001", email: "cliente7@example.com", phone: "0990000007", city: "Sangolquí" },
    { id: "c8", name: "Gabriela Paredes", document: "1803456789", email: "cliente8@example.com", phone: "0990000008", city: "Ambato" },
  ],
  invoices: [{"id": "demo-10", "number": "001-001-000000010", "date": "2026-12-09T15:00:00.000Z", "customer": "Ana Lucía Rivera", "items": [{"name": "Mouse inalámbrico Logitech M185", "quantity": 4, "price": 18.5}], "subtotal": 74.0, "tax": 11.1, "total": 85.1}, {"id": "demo-9", "number": "001-001-000000009", "date": "2026-12-08T15:00:00.000Z", "customer": "Juan Pablo Cevallos", "items": [{"name": "Impresora Epson EcoTank L3250", "quantity": 1, "price": 275}, {"name": "Teclado mecánico Redragon K552", "quantity": 1, "price": 45}], "subtotal": 320, "tax": 48.0, "total": 368.0}, {"id": "demo-8", "number": "001-001-000000008", "date": "2026-12-07T15:00:00.000Z", "customer": "Comercial Andina S.A.", "items": [{"name": "Monitor Samsung 24 pulgadas", "quantity": 3, "price": 189.9}], "subtotal": 569.7, "tax": 85.46, "total": 655.16}, {"id": "demo-7", "number": "001-001-000000007", "date": "2026-12-06T15:00:00.000Z", "customer": "María Fernanda López", "items": [{"name": "Teclado mecánico Redragon K552", "quantity": 2, "price": 45}], "subtotal": 90, "tax": 13.5, "total": 103.5}, {"id": "demo-6", "number": "001-001-000000006", "date": "2026-12-05T15:00:00.000Z", "customer": "Diego Salazar", "items": [{"name": "Laptop Lenovo ThinkPad E14", "quantity": 1, "price": 850}, {"name": "Mouse inalámbrico Logitech M185", "quantity": 3, "price": 18.5}], "subtotal": 905.5, "tax": 135.83, "total": 1041.33}, {"id": "demo-5", "number": "001-001-000000005", "date": "2026-12-04T15:00:00.000Z", "customer": "Ferretería El Tornillo", "items": [{"name": "Impresora Epson EcoTank L3250", "quantity": 1, "price": 275}], "subtotal": 275, "tax": 41.25, "total": 316.25}, {"id": "demo-4", "number": "001-001-000000004", "date": "2026-12-03T15:00:00.000Z", "customer": "Ana Lucía Rivera", "items": [{"name": "Teclado mecánico Redragon K552", "quantity": 1, "price": 45}, {"name": "Mouse inalámbrico Logitech M185", "quantity": 1, "price": 18.5}], "subtotal": 63.5, "tax": 9.53, "total": 73.03}, {"id": "demo-3", "number": "001-001-000000003", "date": "2026-12-02T15:00:00.000Z", "customer": "Juan Pablo Cevallos", "items": [{"name": "Monitor Samsung 24 pulgadas", "quantity": 2, "price": 189.9}], "subtotal": 379.8, "tax": 56.97, "total": 436.77}, {"id": "demo-2", "number": "001-001-000000002", "date": "2026-12-01T15:00:00.000Z", "customer": "Comercial Andina S.A.", "items": [{"name": "Laptop Lenovo ThinkPad E14", "quantity": 1, "price": 850}], "subtotal": 850, "tax": 127.5, "total": 977.5}, {"id": "demo-1", "number": "001-001-000000001", "date": "2026-11-30T15:00:00.000Z", "customer": "María Fernanda López", "items": [{"name": "Mouse inalámbrico Logitech M185", "quantity": 2, "price": 18.5}], "subtotal": 37.0, "tax": 5.55, "total": 42.55}],
  purchases: [], // NUEVO
  cashSessions: [], // NUEVO
};
export const money = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
export function totals(products: Product[], cart: CartItem[]) {
  const subtotal = round(
    cart.reduce(
      (sum, item) =>
        sum + (products.find((p) => p.id === item.productId)?.price ?? 0) * item.quantity,
      0,
    ),
  );
  const tax = round(subtotal * 0.15);
  return { subtotal, tax, total: round(subtotal + tax) };
}
export function authorizeInvoice(
  data: AppData,
  cart: CartItem[],
  customer: string,
  seller = "",
  cash: { paymentMethod?: PaymentMethod; cashSessionId?: string } = {}, // NUEVO
): AppData {
  if (!cart.length) throw new Error("Agrega al menos un producto.");
  const counts = new Map<string, number>();
  for (const item of cart) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0)
      throw new Error("La cantidad debe ser un entero positivo.");
    counts.set(item.productId, (counts.get(item.productId) ?? 0) + item.quantity);
  }
  const items = [...counts].map(([id, quantity]) => {
    const product = data.products.find((p) => p.id === id);
    if (!product || quantity > product.stock)
      throw new Error("Stock insuficiente para completar la factura.");
    return { name: product.name, quantity, price: product.price };
  });
  const invoice: Invoice = {
    id: crypto.randomUUID(),
    number: `001-001-${String(data.invoices.length + 1).padStart(9, "0")}`,
    date: new Date().toISOString(),
    customer,
    items,
    ...totals(data.products, cart),
    ...(seller ? { seller } : {}), // NUEVO
    ...(cash.paymentMethod ? { paymentMethod: cash.paymentMethod } : {}), // NUEVO
    ...(cash.cashSessionId ? { cashSessionId: cash.cashSessionId } : {}), // NUEVO
  };
  return {
    ...data,
    products: data.products.map((p) => ({ ...p, stock: p.stock - (counts.get(p.id) ?? 0) })),
    invoices: [invoice, ...data.invoices],
  };
}

// NUEVO: registra una compra, suma el stock de cada producto y crea una cuenta por pagar pendiente.
export function registerPurchase(data: AppData, supplier: string, lines: PurchaseLine[]): AppData {
  if (!supplier.trim()) throw new Error("Selecciona un proveedor.");
  if (!lines.length) throw new Error("Agrega al menos un producto a la compra.");
  const items: PurchaseItem[] = lines.map((line) => {
    const product = data.products.find((p) => p.id === line.productId);
    if (!product) throw new Error("Producto no encontrado.");
    if (!Number.isInteger(line.quantity) || line.quantity <= 0)
      throw new Error("La cantidad debe ser un entero positivo.");
    if (!Number.isFinite(line.cost) || line.cost < 0) throw new Error("El costo unitario no es válido.");
    return { productId: product.id, name: product.name, quantity: line.quantity, cost: round(line.cost) };
  });
  const subtotal = round(items.reduce((sum, i) => sum + i.cost * i.quantity, 0));
  const tax = round(subtotal * 0.15);
  const purchase: Purchase = {
    id: crypto.randomUUID(),
    number: `CP-${String(data.purchases.length + 1).padStart(6, "0")}`,
    date: new Date().toISOString(),
    supplier: supplier.trim(),
    items,
    subtotal,
    tax,
    total: round(subtotal + tax),
    status: "Pendiente",
  };
  const added = new Map<string, number>();
  for (const i of items) added.set(i.productId, (added.get(i.productId) ?? 0) + i.quantity);
  return {
    ...data,
    products: data.products.map((p) => ({ ...p, stock: p.stock + (added.get(p.id) ?? 0) })),
    purchases: [purchase, ...data.purchases],
  };
}

// NUEVO: marca una compra como pagada, lo que la saca del saldo por pagar.
export function payPurchase(data: AppData, id: string): AppData {
  return {
    ...data,
    purchases: data.purchases.map((p) => (p.id === id ? { ...p, status: "Pagada" as const } : p)),
  };
}

/* ------------------------------------------------------------------ */
/* NUEVO: apertura y cierre de caja                                    */
/* ------------------------------------------------------------------ */

export const openCashSession = (data: AppData): CashSession | undefined =>
  data.cashSessions.find((s) => s.status === "Abierta");

// Ventas cobradas en una caja, agrupadas por forma de pago.
export function salesByMethod(data: AppData, sessionId: string): Record<PaymentMethod, number> {
  const totals: Record<PaymentMethod, number> = { Efectivo: 0, Tarjeta: 0, Transferencia: 0 };
  for (const inv of data.invoices) {
    if (inv.cashSessionId !== sessionId) continue;
    totals[inv.paymentMethod ?? "Efectivo"] = round(totals[inv.paymentMethod ?? "Efectivo"] + inv.total);
  }
  return totals;
}

export function expectedCash(data: AppData, session: CashSession): number {
  return round(session.openingAmount + salesByMethod(data, session.id).Efectivo);
}

export function openCashRegister(data: AppData, openedBy: string, openingAmount: number): AppData {
  if (openCashSession(data)) throw new Error("Ya hay una caja abierta.");
  if (!openedBy.trim()) throw new Error("Indica quién abre la caja.");
  if (!Number.isFinite(openingAmount) || openingAmount < 0) throw new Error("El monto inicial no es válido.");
  const session: CashSession = {
    id: crypto.randomUUID(),
    number: `CAJA-${String(data.cashSessions.length + 1).padStart(4, "0")}`,
    openedAt: new Date().toISOString(),
    openedBy: openedBy.trim(),
    openingAmount: round(openingAmount),
    status: "Abierta",
  };
  return { ...data, cashSessions: [session, ...data.cashSessions] };
}

export function closeCashRegister(data: AppData, closedBy: string, countedAmount: number): AppData {
  const session = openCashSession(data);
  if (!session) throw new Error("No hay una caja abierta.");
  if (!closedBy.trim()) throw new Error("Indica quién cierra la caja.");
  if (!Number.isFinite(countedAmount) || countedAmount < 0) throw new Error("El monto contado no es válido.");
  const expected = expectedCash(data, session);
  const counted = round(countedAmount);
  const closed: CashSession = {
    ...session,
    status: "Cerrada",
    closedAt: new Date().toISOString(),
    closedBy: closedBy.trim(),
    expectedAmount: expected,
    countedAmount: counted,
    difference: round(counted - expected),
  };
  return {
    ...data,
    cashSessions: data.cashSessions.map((s) => (s.id === session.id ? closed : s)),
  };
}
