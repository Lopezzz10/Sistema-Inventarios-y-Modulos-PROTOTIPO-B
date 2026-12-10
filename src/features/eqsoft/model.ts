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
export type OrderStatus = "Borrador" | "En preparación" | "Listo" | "Facturado";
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
  suppliers: Supplier[]; // NUEVO
  expenses: Expense[]; // NUEVO
  expenseCategories: string[]; // NUEVO
  restaurantTables: RestaurantTable[]; // NUEVO: restaurante
  restaurantOrders: RestaurantOrder[]; // NUEVO: restaurante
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
export function expectedCash(data: AppData, session: CashSession): number {
  return round(session.openingAmount + salesByMethod(data, session.id).Efectivo - cashExpensesOf(data, session.id));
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

export function registerExpense(
  data: AppData,
  input: { description: string; category: string; supplierId?: string; paymentMethod: PaymentMethod; amount: number },
): AppData {
  const description = input.description.trim();
  if (!description) throw new Error("Escribe la descripción del gasto.");
  if (!data.expenseCategories.includes(input.category)) throw new Error("Selecciona una categoría.");
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error("El monto debe ser mayor que cero.");
  let cashSessionId: string | undefined;
  if (input.paymentMethod === "Efectivo") {
    const session = openCashSession(data);
    if (!session) throw new Error("Abre una caja para pagar este gasto en efectivo.");
    cashSessionId = session.id;
  }
  const expense: Expense = {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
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

const isOpenOrder = (o: RestaurantOrder) => o.status !== "Facturado";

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

export function cancelRestaurantOrder(data: AppData, orderId: string): AppData {
  const order = orderById(data, orderId);
  if (order.status !== "Borrador") throw new Error("Solo se pueden cancelar pedidos en borrador.");
  return setTableStatus(
    { ...data, restaurantOrders: data.restaurantOrders.filter((o) => o.id !== orderId) },
    order.tableId,
    "Libre",
  );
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

