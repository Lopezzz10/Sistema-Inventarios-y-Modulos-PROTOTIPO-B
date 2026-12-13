export interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  stock: number;
  price: number;
  taxRate?: number; // NUEVO: IVA del producto (0, 5 o 15). Por defecto 15.
  minStock?: number; // NUEVO: stock mínimo para alerta. Por defecto 5.
  active?: boolean; // NUEVO: false = inactivo (no se vende ni se compra). Por defecto activo.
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
  discount?: number; // NUEVO: descuento aplicado (restaurante)
  items: { productId?: string; name: string; quantity: number; price: number }[]; // NUEVO: productId
  subtotal: number;
  status?: "Emitida" | "Anulada"; // NUEVO
  tax: number;
  total: number;
}
// NUEVO: forma de pago de una factura.
export type PaymentMethod = "Efectivo" | "Tarjeta" | "Transferencia";
export const PAYMENT_METHODS: PaymentMethod[] = ["Efectivo", "Tarjeta", "Transferencia"];

// NUEVO: turno de caja. Sólo puede haber una caja abierta a la vez.
// NUEVO: movimientos manuales de caja (RF-08): ingresos y retiros de efectivo durante una caja abierta.
export interface CashMovement {
  id: string;
  sessionId: string;
  tipo: "Ingreso" | "Retiro";
  monto: number;
  motivo: string;
  fecha: string;
  responsable: string;
}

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
  supplierId: string; // NUEVO
  items: PurchaseItem[];
  subtotal: number;
  tax: number;
  total: number;
  status: "Pendiente" | "Pagada" | "Anulada"; // NUEVO: Anulada
}

export interface PurchaseLine {
  productId: string;
  quantity: number;
  cost: number;
}

// NUEVO: proveedores del catálogo compartido por Compras, Tesorería y Respaldo.
export interface Supplier {
  id: string;
  name: string;
  ruc: string;
  phone: string;
  email: string;
  city: string;
}

// NUEVO: gasto operativo. En efectivo descuenta de la caja abierta; en tarjeta o transferencia sale del banco.
export interface Expense {
  id: string;
  date: string;
  description: string;
  category: string;
  supplierId?: string;
  paymentMethod: PaymentMethod;
  amount: number;
  cashSessionId?: string;
}

// NUEVO: restaurante. Mesas, pedidos por mesa y su paso por cocina hasta el cobro.
export type TableStatus = "Libre" | "Ocupada";
export interface RestaurantTable {
  id: string;
  name: string;
  status: TableStatus;
}
export type OrderStatus = "Borrador" | "En preparación" | "Listo" | "Facturado" | "Cancelado"; // NUEVO: Cancelado
export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
  taxRate?: number; // NUEVO
}
export interface RestaurantOrder {
  id: string;
  number: string;
  tableId: string;
  waiter: string;
  status: OrderStatus;
  createdAt: string;
  items: OrderItem[];
  invoiceId?: string;
}

export interface AppData {
  products: Product[];
  customers: Customer[];
  invoices: Invoice[];
  purchases: Purchase[]; // NUEVO
  cashSessions: CashSession[]; // NUEVO
  cashMovements: CashMovement[]; // NUEVO: ingresos y retiros manuales de caja
  suppliers: Supplier[]; // NUEVO
  expenses: Expense[]; // NUEVO
  expenseCategories: string[]; // NUEVO
  restaurantTables: RestaurantTable[]; // NUEVO: restaurante
  restaurantOrders: RestaurantOrder[]; // NUEVO: restaurante
}
// NUEVO (restaurante): categorías que forman parte del menú. Solo estos productos aparecen al tomar un pedido.
export const RESTAURANT_CATEGORIES = ["Comidas", "Bebidas", "Postres"] as const;

// NUEVO (restaurante): platos del menú. Se agregan al catálogo al cargar la app (ver withRestaurantDishes);
// no van en initialData para no alterar el inventario de demostración.
export const RESTAURANT_DISHES: Product[] = [
  { id: "r-1", code: "REST-001", name: "Encebollado de pescado", category: "Comidas", stock: 25, price: 5.0 },
  { id: "r-2", code: "REST-002", name: "Seco de pollo", category: "Comidas", stock: 25, price: 4.5 },
  { id: "r-3", code: "REST-003", name: "Hornado con mote", category: "Comidas", stock: 15, price: 7.5 },
  { id: "r-4", code: "REST-004", name: "Arroz con menestra y carne asada", category: "Comidas", stock: 20, price: 5.5 },
  { id: "r-5", code: "REST-005", name: "Caldo de patas", category: "Comidas", stock: 20, price: 4.0 },
  { id: "r-6", code: "REST-006", name: "Bolón de verde con chicharrón", category: "Comidas", stock: 20, price: 3.5 },
  { id: "r-7", code: "REST-007", name: "Jugo de naranja", category: "Bebidas", stock: 40, price: 2.0 },
  { id: "r-8", code: "REST-008", name: "Gaseosa", category: "Bebidas", stock: 60, price: 1.25 },
  { id: "r-9", code: "REST-009", name: "Agua de horchata", category: "Bebidas", stock: 30, price: 1.5 },
  { id: "r-10", code: "REST-010", name: "Helado de paila", category: "Postres", stock: 30, price: 2.0 },
  { id: "r-11", code: "REST-011", name: "Tres leches", category: "Postres", stock: 12, price: 3.0 },
];

export const isRestaurantDish = (p: Product): boolean => (RESTAURANT_CATEGORIES as readonly string[]).includes(p.category);

// Agrega al catálogo los platos que aún no existan (para navegadores con datos guardados antes de este cambio).
export function withRestaurantDishes(products: Product[]): Product[] {
  const ids = new Set(products.map((p) => p.id));
  return [...products, ...RESTAURANT_DISHES.filter((d) => !ids.has(d.id))];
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
  cashMovements: [], // NUEVO: sin movimientos en los datos iniciales
  suppliers: [
    { id: "s1", name: "Redes del Pacífico", ruc: "0991122334001", phone: "04 255 8899", email: "ventas@redes.example", city: "Guayaquil" },
    { id: "s2", name: "Distribuidora Tecno S.A.", ruc: "1790011223001", phone: "02 234 5678", email: "ventas@tecno.example", city: "Quito" },
    { id: "s3", name: "Papelería Central", ruc: "0992233445001", phone: "04 230 1122", email: "info@papeleria.example", city: "Guayaquil" },
  ], // NUEVO
  expenses: [
    { id: "e1", date: "2026-12-09T15:00:00.000Z", description: "Resmas de papel", category: "Suministros", supplierId: "s3", paymentMethod: "Efectivo", amount: 18.75 },
    { id: "e2", date: "2026-12-05T15:00:00.000Z", description: "Pago de internet", category: "Servicios básicos", paymentMethod: "Transferencia", amount: 35 },
    { id: "e3", date: "2026-12-08T15:00:00.000Z", description: "Combustible de reparto", category: "Transporte", paymentMethod: "Tarjeta", amount: 22.5 },
  ], // NUEVO
  expenseCategories: ["Servicios básicos", "Transporte", "Suministros"], // NUEVO
  restaurantTables: [
    { id: "t1", name: "Mesa 1", status: "Libre" },
    { id: "t2", name: "Mesa 2", status: "Libre" },
    { id: "t3", name: "Mesa 3", status: "Libre" },
    { id: "t4", name: "Mesa 4", status: "Libre" },
    { id: "t5", name: "Mesa 5", status: "Libre" },
    { id: "t6", name: "Mesa 6", status: "Libre" },
  ], // NUEVO
  restaurantOrders: [], // NUEVO
};
export const money = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
// NUEVO: reglas de producto con valores por defecto para los datos existentes.
export const taxRateOf = (p: Product | undefined) => p?.taxRate ?? 15;
export const minStockOf = (p: Product) => p.minStock ?? 5;
export const isProductActive = (p: Product) => p.active !== false;
// NUEVO: sólo las facturas que no fueron anuladas cuentan en totales e indicadores.
export const activeInvoices = (data: AppData) => data.invoices.filter((i) => i.status !== "Anulada");

// NUEVO: rango de fechas para filtros (RF-09). Fechas "YYYY-MM-DD" en día local, extremos incluidos.
export function monthRange(today: Date = new Date()): { from: string; to: string } {
  const y = today.getFullYear();
  const m = today.getMonth();
  const last = new Date(y, m + 1, 0).getDate();
  return { from: localDayKey(new Date(y, m, 1)), to: localDayKey(new Date(y, m, last)) };
}

// NUEVO: devuelve el mensaje de error del rango, o null si es válido.
export function dateRangeError(from: string, to: string): string | null {
  if (!isValidDayKey(from) || !isValidDayKey(to)) return "Indica una fecha válida en Desde y Hasta.";
  if (from > to) return "La fecha Desde no puede ser posterior a Hasta.";
  return null;
}

// NUEVO: facturas cuya fecha de emisión cae en el rango. Las anuladas siguen en la lista (se marcan), pero no suman en totales.
// NUEVO: cualquier registro con fecha ISO (facturas, compras), extremos incluidos, en día local.
export function filterByDateRange<T extends { date: string }>(items: T[], from: string, to: string): T[] {
  const error = dateRangeError(from, to);
  if (error) throw new Error(error);
  return items.filter((item) => {
    const day = localDayKey(new Date(item.date));
    return day >= from && day <= to;
  });
}

export function filterInvoicesByDate(invoices: Invoice[], from: string, to: string): Invoice[] {
  return filterByDateRange(invoices, from, to);
}

// NUEVO: totales de facturas no anuladas.
export function invoiceTotals(invoices: Invoice[]) {
  const active = invoices.filter((i) => i.status !== "Anulada");
  const sum = (pick: (i: Invoice) => number) => round(active.reduce((s, i) => s + pick(i), 0));
  return { count: active.length, subtotal: sum((i) => i.subtotal), tax: sum((i) => i.tax), total: sum((i) => i.total) };
}

// Subtotal bruto, descuento (sobre el subtotal) e IVA de cada producto sobre su base neta.
export function totals(products: Product[], cart: CartItem[], discountPct = 0) {
  let subtotal = 0;
  let tax = 0;
  const factor = 1 - discountPct / 100;
  for (const item of cart) {
    const product = products.find((p) => p.id === item.productId);
    const gross = round((product?.price ?? 0) * item.quantity);
    subtotal = round(subtotal + gross);
    tax = round(tax + (gross * factor * taxRateOf(product)) / 100);
  }
  const discount = round((subtotal * discountPct) / 100);
  return { subtotal, discount, tax, total: round(subtotal - discount + tax) };
}

export function authorizeInvoice(
  data: AppData,
  cart: CartItem[],
  customer: string,
  seller = "",
  options: { paymentMethod?: PaymentMethod; cashSessionId?: string; discountPct?: number } = {}, // NUEVO: descuento
): AppData {
  if (!cart.length) throw new Error("Agrega al menos un producto.");
  const discountPct = options.discountPct ?? 0;
  if (!Number.isFinite(discountPct) || discountPct < 0 || discountPct > 100)
    throw new Error("El descuento debe estar entre 0 y 100%.");
  const counts = new Map<string, number>();
  for (const item of cart) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0)
      throw new Error("La cantidad debe ser un entero positivo.");
    counts.set(item.productId, (counts.get(item.productId) ?? 0) + item.quantity);
  }
  const items = [...counts].map(([id, quantity]) => {
    const product = data.products.find((p) => p.id === id);
    if (!product) throw new Error("Stock insuficiente para completar la factura.");
    if (!isProductActive(product)) throw new Error(`${product.name} está inactivo.`);
    if (quantity > product.stock) throw new Error("Stock insuficiente para completar la factura.");
    return { productId: product.id, name: product.name, quantity, price: product.price };
  });
  const amounts = totals(data.products, cart, discountPct);
  const invoice: Invoice = {
    id: crypto.randomUUID(),
    number: `001-001-${String(data.invoices.length + 1).padStart(9, "0")}`,
    date: new Date().toISOString(),
    customer,
    items,
    subtotal: amounts.subtotal,
    discount: amounts.discount,
    tax: amounts.tax,
    total: amounts.total,
    status: "Emitida",
    ...(seller ? { seller } : {}),
    ...(options.paymentMethod ? { paymentMethod: options.paymentMethod } : {}),
    ...(options.cashSessionId ? { cashSessionId: options.cashSessionId } : {}),
  };
  return {
    ...data,
    products: data.products.map((p) => ({ ...p, stock: p.stock - (counts.get(p.id) ?? 0) })),
    invoices: [invoice, ...data.invoices],
  };
}

// NUEVO: registra una compra, suma el stock de cada producto y crea una cuenta por pagar pendiente.
export function registerPurchase(data: AppData, supplierId: string, lines: PurchaseLine[]): AppData {
  const supplier = data.suppliers.find((s) => s.id === supplierId);
  if (!supplier) throw new Error("Selecciona un proveedor.");
  if (!lines.length) throw new Error("Agrega al menos un producto a la compra.");
  const items: PurchaseItem[] = lines.map((line) => {
    const product = data.products.find((p) => p.id === line.productId);
    if (!product) throw new Error("Producto no encontrado.");
    if (!isProductActive(product)) throw new Error(`${product.name} está inactivo.`); // NUEVO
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
    supplier: supplier.name,
    supplierId: supplier.id,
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

// Gastos pagados en efectivo desde una caja.
export function cashExpensesOf(data: AppData, sessionId: string): number {
  return round(data.expenses.filter((e) => e.cashSessionId === sessionId).reduce((sum, e) => sum + e.amount, 0));
}

// Efectivo que debe haber: monto inicial + ventas en efectivo - gastos pagados en efectivo.
// NUEVO: suma de ingresos y de retiros manuales de una caja.
export function cashMovementTotals(data: AppData, sessionId: string): { ingresos: number; retiros: number } {
  let ingresos = 0;
  let retiros = 0;
  for (const m of data.cashMovements) {
    if (m.sessionId !== sessionId) continue;
    if (m.tipo === "Ingreso") ingresos += m.monto;
    else retiros += m.monto;
  }
  return { ingresos: round(ingresos), retiros: round(retiros) };
}

export function expectedCash(data: AppData, session: CashSession): number {
  const movements = cashMovementTotals(data, session.id); // NUEVO: ingresos suman, retiros restan
  return round(
    session.openingAmount +
      salesByMethod(data, session.id).Efectivo -
      cashExpensesOf(data, session.id) +
      movements.ingresos -
      movements.retiros,
  );
}

// NUEVO: registra un ingreso o retiro. Exige caja abierta; un retiro no puede superar el efectivo esperado.
export function registerCashMovement(
  data: AppData,
  input: { tipo: CashMovement["tipo"]; monto: number; motivo: string; responsable: string },
): AppData {
  const session = openCashSession(data);
  if (!session) throw new Error("Abre una caja para registrar movimientos.");
  if (input.tipo !== "Ingreso" && input.tipo !== "Retiro") throw new Error("El tipo de movimiento no es válido.");
  const motivo = input.motivo.trim();
  if (!motivo) throw new Error("Escribe el motivo del movimiento.");
  if (!input.responsable.trim()) throw new Error("Indica quién registra el movimiento.");
  if (!Number.isFinite(input.monto) || input.monto <= 0) throw new Error("El monto debe ser mayor que cero.");
  const monto = round(input.monto);
  if (input.tipo === "Retiro") {
    const disponible = expectedCash(data, session);
    if (monto > disponible) throw new Error(`El retiro supera el efectivo esperado en caja (${money(disponible)}).`);
  }
  const movement: CashMovement = {
    id: crypto.randomUUID(),
    sessionId: session.id,
    tipo: input.tipo,
    monto,
    motivo,
    fecha: new Date().toISOString(),
    responsable: input.responsable.trim(),
  };
  return { ...data, cashMovements: [movement, ...data.cashMovements] };
}

// NUEVO: solo se elimina un movimiento de la caja abierta; los de una caja cerrada son definitivos.
export function removeCashMovement(data: AppData, id: string): AppData {
  const movement = data.cashMovements.find((m) => m.id === id);
  if (!movement) return data;
  const session = data.cashSessions.find((s) => s.id === movement.sessionId);
  if (session?.status === "Cerrada") throw new Error("Este movimiento pertenece a una caja cerrada.");
  return { ...data, cashMovements: data.cashMovements.filter((m) => m.id !== id) };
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

/* ------------------------------------------------------------------ */
/* NUEVO: proveedores, gastos y categorías                             */
/* ------------------------------------------------------------------ */

export type SupplierInput = Omit<Supplier, "id">;

function checkSupplier(data: AppData, input: SupplierInput, id?: string) {
  const name = input.name.trim();
  if (!name) throw new Error("Escribe el nombre del proveedor.");
  if (data.suppliers.some((s) => s.id !== id && s.name.toLowerCase() === name.toLowerCase()))
    throw new Error("Ya existe un proveedor con ese nombre.");
  const ruc = input.ruc.trim(); // NUEVO: el RUC es obligatorio y no se repite
  if (!ruc) throw new Error("Escribe el RUC del proveedor.");
  if (data.suppliers.some((s) => s.id !== id && s.ruc === ruc)) throw new Error("Ya existe un proveedor con ese RUC.");
  return { ...input, name, ruc: input.ruc.trim(), phone: input.phone.trim(), email: input.email.trim(), city: input.city.trim() };
}

export function addSupplier(data: AppData, input: SupplierInput): AppData {
  const clean = checkSupplier(data, input);
  return { ...data, suppliers: [...data.suppliers, { id: crypto.randomUUID(), ...clean }] };
}

// Al renombrar, las compras ya registradas muestran el nombre nuevo (se enlazan por id).
export function updateSupplier(data: AppData, id: string, input: SupplierInput): AppData {
  const clean = checkSupplier(data, input, id);
  return {
    ...data,
    suppliers: data.suppliers.map((s) => (s.id === id ? { ...s, ...clean } : s)),
    purchases: data.purchases.map((p) => (p.supplierId === id ? { ...p, supplier: clean.name } : p)),
  };
}

export function removeSupplier(data: AppData, id: string): AppData {
  if (data.purchases.some((p) => p.supplierId === id) || data.expenses.some((e) => e.supplierId === id))
    throw new Error("Este proveedor tiene compras o gastos registrados y no se puede eliminar.");
  return { ...data, suppliers: data.suppliers.filter((s) => s.id !== id) };
}

// NUEVO: día calendario local en formato YYYY-MM-DD (evita el desfase de toISOString en Ecuador).
export function localDayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// NUEVO: true solo si el texto es una fecha real del calendario (rechaza 2026-02-30).
export function isValidDayKey(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const y = Number(match[1]);
  const mo = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(y, mo - 1, d);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d;
}

// NUEVO: día (YYYY-MM-DD) de un gasto guardado, ya sea de demostración o registrado después.
export function expenseDay(date: string): string {
  return localDayKey(new Date(date));
}

export function registerExpense(
  data: AppData,
  input: {
    description: string;
    category: string;
    supplierId?: string;
    paymentMethod: PaymentMethod;
    amount: number;
    date?: string; // NUEVO: "YYYY-MM-DD"; si se omite, es hoy.
  },
): AppData {
  const description = input.description.trim();
  if (!description) throw new Error("Escribe la descripción del gasto.");
  if (!data.expenseCategories.includes(input.category)) throw new Error("Selecciona una categoría.");
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error("El monto debe ser mayor que cero.");
  // NUEVO: fecha del gasto. Se valida antes de tocar la caja.
  const day = input.date ?? localDayKey();
  if (!day.trim()) throw new Error("Escribe la fecha del gasto.");
  if (!isValidDayKey(day)) throw new Error("La fecha del gasto no es válida.");
  if (day > localDayKey()) throw new Error("La fecha del gasto no puede ser posterior a hoy.");
  let cashSessionId: string | undefined;
  // NUEVO: la fecha elegida no cambia la regla de caja: un gasto en efectivo siempre exige caja abierta.
  if (input.paymentMethod === "Efectivo") {
    const session = openCashSession(data);
    if (!session) throw new Error("Abre una caja para pagar este gasto en efectivo.");
    cashSessionId = session.id;
  }
  const [y, mo, d] = day.split("-").map(Number) as [number, number, number];
  const expense: Expense = {
    id: crypto.randomUUID(),
    // NUEVO: se guarda a mediodía local para que el día no cambie al mostrarlo en cualquier zona de Ecuador.
    date: new Date(y, mo - 1, d, 12).toISOString(),
    description,
    category: input.category,
    paymentMethod: input.paymentMethod,
    amount: round(input.amount),
    ...(input.supplierId ? { supplierId: input.supplierId } : {}),
    ...(cashSessionId ? { cashSessionId } : {}),
  };
  return { ...data, expenses: [expense, ...data.expenses] };
}

export function removeExpense(data: AppData, id: string): AppData {
  const expense = data.expenses.find((e) => e.id === id);
  if (!expense) return data;
  if (expense.cashSessionId) {
    const session = data.cashSessions.find((c) => c.id === expense.cashSessionId);
    if (session?.status === "Cerrada") throw new Error("Este gasto pertenece a una caja cerrada.");
  }
  return { ...data, expenses: data.expenses.filter((e) => e.id !== id) };
}

export function addExpenseCategory(data: AppData, name: string): AppData {
  const clean = name.trim();
  if (!clean) throw new Error("Escribe el nombre de la categoría.");
  if (data.expenseCategories.some((c) => c.toLowerCase() === clean.toLowerCase()))
    throw new Error("Esa categoría ya existe.");
  return { ...data, expenseCategories: [...data.expenseCategories, clean] };
}

export function removeExpenseCategory(data: AppData, name: string): AppData {
  if (data.expenses.some((e) => e.category === name))
    throw new Error("Hay gastos en esta categoría y no se puede eliminar.");
  return { ...data, expenseCategories: data.expenseCategories.filter((c) => c !== name) };
}

// Gastos pagados con tarjeta o transferencia: salen del banco y afectan a Tesorería.
export const bankExpensesTotal = (data: AppData): number =>
  round(data.expenses.filter((e) => e.paymentMethod !== "Efectivo").reduce((sum, e) => sum + e.amount, 0));

/* ------------------------------------------------------------------ */
/* NUEVO: restaurante — mesas, pedidos, cocina y cobro                 */
/* ------------------------------------------------------------------ */

const isOpenOrder = (o: RestaurantOrder) => o.status !== "Facturado" && o.status !== "Cancelado";

export const openOrderOf = (data: AppData, tableId: string) =>
  data.restaurantOrders.find((o) => o.tableId === tableId && isOpenOrder(o));

function orderById(data: AppData, id: string): RestaurantOrder {
  const order = data.restaurantOrders.find((o) => o.id === id);
  if (!order) throw new Error("Pedido no encontrado.");
  return order;
}

const replaceOrder = (data: AppData, next: RestaurantOrder): AppData => ({
  ...data,
  restaurantOrders: data.restaurantOrders.map((o) => (o.id === next.id ? next : o)),
});

const setTableStatus = (data: AppData, tableId: string, status: TableStatus): AppData => ({
  ...data,
  restaurantTables: data.restaurantTables.map((t) => (t.id === tableId ? { ...t, status } : t)),
});

export function addRestaurantTable(data: AppData, name: string): AppData {
  const clean = name.trim();
  if (!clean) throw new Error("Escribe el nombre de la mesa.");
  if (data.restaurantTables.some((t) => t.name.toLowerCase() === clean.toLowerCase()))
    throw new Error("Ya existe una mesa con ese nombre.");
  return { ...data, restaurantTables: [...data.restaurantTables, { id: crypto.randomUUID(), name: clean, status: "Libre" }] };
}

export function setRestaurantTableStatus(data: AppData, tableId: string, status: TableStatus): AppData {
  if (status === "Libre" && openOrderOf(data, tableId)) throw new Error("La mesa tiene un pedido abierto.");
  return setTableStatus(data, tableId, status);
}

export function removeRestaurantTable(data: AppData, tableId: string): AppData {
  if (openOrderOf(data, tableId)) throw new Error("La mesa tiene un pedido abierto.");
  return { ...data, restaurantTables: data.restaurantTables.filter((t) => t.id !== tableId) };
}

export function openRestaurantOrder(data: AppData, tableId: string, waiter: string): AppData {
  if (!data.restaurantTables.some((t) => t.id === tableId)) throw new Error("Mesa no encontrada.");
  if (!waiter.trim()) throw new Error("Indica el mesero que atiende.");
  if (openOrderOf(data, tableId)) throw new Error("La mesa ya tiene un pedido abierto.");
  const order: RestaurantOrder = {
    id: crypto.randomUUID(),
    number: `PED-${String(data.restaurantOrders.length + 1).padStart(4, "0")}`,
    tableId,
    waiter: waiter.trim(),
    status: "Borrador",
    createdAt: new Date().toISOString(),
    items: [],
  };
  return setTableStatus({ ...data, restaurantOrders: [order, ...data.restaurantOrders] }, tableId, "Ocupada");
}

export function addOrderItem(data: AppData, orderId: string, productId: string, quantity: number): AppData {
  const order = orderById(data, orderId);
  if (order.status !== "Borrador") throw new Error("Solo se pueden añadir platos a un pedido en borrador.");
  if (!Number.isInteger(quantity) || quantity <= 0) throw new Error("La cantidad debe ser un entero positivo.");
  const product = data.products.find((p) => p.id === productId);
  if (!product) throw new Error("Plato no encontrado.");
  if (!isProductActive(product)) throw new Error(`${product.name} está inactivo.`);
  const current = order.items.find((i) => i.productId === productId)?.quantity ?? 0;
  if (current + quantity > product.stock) throw new Error(`Solo hay ${product.stock} unidades de ${product.name}.`);
  const items = current
    ? order.items.map((i) => (i.productId === productId ? { ...i, quantity: i.quantity + quantity } : i))
    : [...order.items, { productId, name: product.name, quantity, price: product.price, taxRate: taxRateOf(product) }];
  return replaceOrder(data, { ...order, items });
}

export function removeOrderItem(data: AppData, orderId: string, productId: string): AppData {
  const order = orderById(data, orderId);
  if (order.status !== "Borrador") throw new Error("Solo se pueden quitar platos de un pedido en borrador.");
  return replaceOrder(data, { ...order, items: order.items.filter((i) => i.productId !== productId) });
}

export function sendOrderToKitchen(data: AppData, orderId: string): AppData {
  const order = orderById(data, orderId);
  if (order.status !== "Borrador") throw new Error("Este pedido ya fue enviado a cocina.");
  if (!order.items.length) throw new Error("Agrega al menos un plato antes de enviar a cocina.");
  return replaceOrder(data, { ...order, status: "En preparación" });
}

export function markOrderReady(data: AppData, orderId: string): AppData {
  const order = orderById(data, orderId);
  if (order.status !== "En preparación") throw new Error("El pedido no está en preparación.");
  return replaceOrder(data, { ...order, status: "Listo" });
}

// Cancela un pedido sin facturar y libera la mesa. No toca el stock: solo se descuenta al facturar.
// Un borrador nunca llegó a cocina, así que se quita. Un pedido ya enviado queda como "Cancelado" para la auditoría.
export function cancelRestaurantOrder(data: AppData, orderId: string): AppData {
  const order = orderById(data, orderId);
  if (order.status === "Facturado" || order.status === "Cancelado") throw new Error("Este pedido ya no se puede cancelar.");
  if (order.status === "Borrador") {
    return setTableStatus(
      { ...data, restaurantOrders: data.restaurantOrders.filter((o) => o.id !== orderId) },
      order.tableId,
      "Libre",
    );
  }
  return setTableStatus(replaceOrder(data, { ...order, status: "Cancelado" }), order.tableId, "Libre");
}

export function restaurantTotals(items: { price: number; quantity: number; taxRate?: number }[], discountPct: number) {
  const subtotal = round(items.reduce((sum, i) => sum + i.price * i.quantity, 0));
  const discount = round((subtotal * discountPct) / 100);
  const factor = 1 - discountPct / 100;
  const tax = round(items.reduce((sum, i) => sum + (i.price * i.quantity * factor * (i.taxRate ?? 15)) / 100, 0));
  return { subtotal, discount, base: round(subtotal - discount), tax, total: round(subtotal - discount + tax) };
}

// Convierte el pedido en una factura simulada: descuenta stock, cobra en la caja abierta y libera la mesa.
export function billRestaurantOrder(
  data: AppData,
  orderId: string,
  opts: { discountPct: number; paymentMethod: PaymentMethod; customer: string; seller: string },
): AppData {
  const order = orderById(data, orderId);
  if (order.status === "Facturado") throw new Error("Este pedido ya está facturado.");
  if (order.status === "Borrador") throw new Error("Envía el pedido a cocina antes de cobrarlo.");
  if (!Number.isFinite(opts.discountPct) || opts.discountPct < 0 || opts.discountPct > 100)
    throw new Error("El descuento debe estar entre 0 y 100%.");
  const session = openCashSession(data);
  if (!session) throw new Error("Abre una caja antes de cobrar la mesa.");
  for (const item of order.items) {
    const product = data.products.find((p) => p.id === item.productId);
    if (!product || item.quantity > product.stock) throw new Error(`Stock insuficiente de ${item.name}.`);
  }
  const totals = restaurantTotals(order.items, opts.discountPct);
  const invoice: Invoice = {
    id: crypto.randomUUID(),
    number: `001-001-${String(data.invoices.length + 1).padStart(9, "0")}`,
    date: new Date().toISOString(),
    customer: opts.customer.trim() || "Consumidor final",
    items: order.items.map((i) => ({ productId: i.productId, name: i.name, quantity: i.quantity, price: i.price })),
    subtotal: totals.subtotal,
    discount: totals.discount,
    tax: totals.tax,
    total: totals.total,
    paymentMethod: opts.paymentMethod,
    cashSessionId: session.id,
    ...(opts.seller ? { seller: opts.seller } : {}),
  };
  const counts = new Map<string, number>();
  for (const item of order.items) counts.set(item.productId, (counts.get(item.productId) ?? 0) + item.quantity);
  const next: AppData = {
    ...data,
    products: data.products.map((p) => ({ ...p, stock: p.stock - (counts.get(p.id) ?? 0) })),
    invoices: [invoice, ...data.invoices],
  };
  return setTableStatus(replaceOrder(next, { ...order, status: "Facturado", invoiceId: invoice.id }), order.tableId, "Libre");
}

/* ------------------------------------------------------------------ */
/* NUEVO: datos de demostración quemados en el código.                 */
/* initialData queda limpio para las pruebas; la app arranca con demoData. */
/* ------------------------------------------------------------------ */
export const demoData: AppData = {
  ...initialData,
  // Caja abierta por Luis Vera con $20.00 de efectivo inicial.
  cashSessions: [
    {
      id: "c-demo",
      number: "CAJA-0001",
      openedAt: "2026-12-10T13:00:00.000Z",
      openedBy: "Luis Vera",
      openingAmount: 20,
      status: "Abierta",
    },
  ],
  restaurantTables: [
    { id: "t1", name: "Mesa 1", status: "Ocupada" },
    { id: "t2", name: "Mesa 2", status: "Ocupada" },
    { id: "t3", name: "Mesa 3", status: "Ocupada" },
    { id: "t4", name: "Mesa 4", status: "Libre" },
    { id: "t5", name: "Mesa 5", status: "Libre" },
    { id: "t6", name: "Mesa 6", status: "Libre" },
  ],
  restaurantOrders: [
    // Mesa 1: enviado a cocina, aún en preparación. Subtotal $82.00.
    {
      id: "o-demo-1",
      number: "PED-0001",
      tableId: "t1",
      waiter: "Pedro Ortiz",
      status: "En preparación",
      createdAt: "2026-12-10T13:10:00.000Z",
      items: [
        { productId: "p2", name: "Mouse inalámbrico Logitech M185", quantity: 2, price: 18.5 },
        { productId: "p4", name: "Teclado mecánico Redragon K552", quantity: 1, price: 45 },
      ],
    },
    // Mesa 2: listo para cobrar. Subtotal $71.90.
    {
      id: "o-demo-2",
      number: "PED-0002",
      tableId: "t2",
      waiter: "Pedro Ortiz",
      status: "Listo",
      createdAt: "2026-12-10T13:20:00.000Z",
      items: [
        { productId: "p8", name: "Audífonos Logitech H390", quantity: 1, price: 34.9 },
        { productId: "p2", name: "Mouse inalámbrico Logitech M185", quantity: 2, price: 18.5 },
      ],
    },
    // Mesa 3: borrador del mesero, todavía no enviado a cocina. Subtotal $90.00.
    {
      id: "o-demo-3",
      number: "PED-0003",
      tableId: "t3",
      waiter: "Pedro Ortiz",
      status: "Borrador",
      createdAt: "2026-12-10T13:30:00.000Z",
      items: [{ productId: "p4", name: "Teclado mecánico Redragon K552", quantity: 2, price: 45 }],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* NUEVO: productos (alta, edición, inactivación) y anulaciones        */
/* ------------------------------------------------------------------ */

export const TAX_RATES = [0, 5, 15];

export interface ProductInput {
  code: string;
  name: string;
  category: string;
  price: number;
  taxRate: number;
  minStock: number;
  stock?: number; // solo al crear; el stock después se ajusta con compras y ventas
}

export function saveProduct(data: AppData, input: ProductInput, id?: string): AppData {
  const code = input.code.trim();
  const name = input.name.trim();
  const category = input.category.trim() || "General";
  if (!code) throw new Error("Escribe el código del producto.");
  if (!name) throw new Error("Escribe el nombre del producto.");
  if (!Number.isFinite(input.price) || input.price < 0) throw new Error("El precio no es válido.");
  if (!TAX_RATES.includes(input.taxRate)) throw new Error("El IVA debe ser 0%, 5% o 15%.");
  if (!Number.isInteger(input.minStock) || input.minStock < 0)
    throw new Error("El stock mínimo debe ser un entero mayor o igual a cero.");
  if (data.products.some((p) => p.id !== id && p.code.toLowerCase() === code.toLowerCase()))
    throw new Error("Ya existe un producto con ese código.");
  const price = round(input.price);
  if (id) {
    if (!data.products.some((p) => p.id === id)) throw new Error("Producto no encontrado.");
    return {
      ...data,
      products: data.products.map((p) =>
        p.id === id ? { ...p, code, name, category, price, taxRate: input.taxRate, minStock: input.minStock } : p,
      ),
    };
  }
  if (!Number.isInteger(input.stock) || (input.stock ?? -1) < 0)
    throw new Error("El stock inicial debe ser un entero mayor o igual a cero.");
  const product: Product = {
    id: crypto.randomUUID(),
    code,
    name,
    category,
    price,
    stock: input.stock as number,
    taxRate: input.taxRate,
    minStock: input.minStock,
    active: true,
  };
  return { ...data, products: [...data.products, product] };
}

export function setProductActive(data: AppData, id: string, active: boolean): AppData {
  if (!data.products.some((p) => p.id === id)) throw new Error("Producto no encontrado.");
  return { ...data, products: data.products.map((p) => (p.id === id ? { ...p, active } : p)) };
}

// Anula una factura y devuelve al stock lo que vendió. Las facturas antiguas sin productId se enlazan por nombre.
export function annulInvoice(data: AppData, id: string): AppData {
  const invoice = data.invoices.find((i) => i.id === id);
  if (!invoice) throw new Error("Factura no encontrada.");
  if (invoice.status === "Anulada") throw new Error("Esta factura ya está anulada.");
  if (invoice.cashSessionId && data.cashSessions.find((s) => s.id === invoice.cashSessionId)?.status === "Cerrada")
    throw new Error("La factura pertenece a una caja cerrada y no se puede anular.");
  const restore = new Map<string, number>();
  for (const item of invoice.items) {
    const product = item.productId
      ? data.products.find((p) => p.id === item.productId)
      : data.products.find((p) => p.name === item.name);
    if (product) restore.set(product.id, (restore.get(product.id) ?? 0) + item.quantity);
  }
  return {
    ...data,
    products: data.products.map((p) => ({ ...p, stock: p.stock + (restore.get(p.id) ?? 0) })),
    invoices: data.invoices.map((i) => (i.id === id ? { ...i, status: "Anulada" as const } : i)),
  };
}

// Anula una compra y retira del stock lo que ingresó. No se puede si ya se vendieron esas unidades.
export function annulPurchase(data: AppData, id: string): AppData {
  const purchase = data.purchases.find((p) => p.id === id);
  if (!purchase) throw new Error("Compra no encontrada.");
  if (purchase.status === "Anulada") throw new Error("Esta compra ya está anulada.");
  for (const item of purchase.items) {
    const product = data.products.find((p) => p.id === item.productId);
    if (!product || product.stock < item.quantity)
      throw new Error(`No hay stock suficiente de ${item.name} para anular la compra.`);
  }
  const counts = new Map<string, number>();
  for (const item of purchase.items) counts.set(item.productId, (counts.get(item.productId) ?? 0) + item.quantity);
  return {
    ...data,
    products: data.products.map((p) => ({ ...p, stock: p.stock - (counts.get(p.id) ?? 0) })),
    purchases: data.purchases.map((p) => (p.id === id ? { ...p, status: "Anulada" as const } : p)),
  };
}

