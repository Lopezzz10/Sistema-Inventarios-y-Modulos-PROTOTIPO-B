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
  items: { name: string; quantity: number; price: number }[];
  subtotal: number;
  tax: number;
  total: number;
}
export interface AppData {
  products: Product[];
  customers: Customer[];
  invoices: Invoice[];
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
  ],
  invoices: [],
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
export function authorizeInvoice(data: AppData, cart: CartItem[], customer: string): AppData {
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
  };
  return {
    ...data,
    products: data.products.map((p) => ({ ...p, stock: p.stock - (counts.get(p.id) ?? 0) })),
    invoices: [invoice, ...data.invoices],
  };
}
