// NUEVO ARCHIVO: reportes de ventas, compras e inventario, con las mismas reglas que las pantallas (RF-09).
import { filterByDateRange, invoiceTotals, money, type AppData } from "./model";
import { buildReportHtml, printReport, type ReportDocument } from "./report-pdf";

export interface DateRange {
  from: string; // "YYYY-MM-DD"
  to: string;
}

export const INVOICE_NOTE = "Comprobantes simulados, sin validez tributaria.";

const dmy = (key: string) => {
  const [y, m, d] = key.split("-");
  return `${d}/${m}/${y}`;
};

export function periodLabel(range: DateRange | null): string {
  return range ? `Del ${dmy(range.from)} al ${dmy(range.to)}` : "Todas las fechas";
}

const inRange = <T extends { date: string }>(items: T[], range: DateRange | null): T[] =>
  range ? filterByDateRange(items, range.from, range.to) : items;

// Mismos totales que la pantalla: solo facturas no anuladas dentro del rango.
export function salesReport(data: AppData, range: DateRange | null, generatedAt: string): ReportDocument {
  const rows = inRange(data.invoices, range).filter((i) => i.status !== "Anulada");
  const totals = invoiceTotals(rows);
  return {
    title: "Reporte de ventas",
    period: periodLabel(range),
    generatedAt,
    headers: ["Número", "Fecha", "Cliente", "Subtotal", "IVA", "Total"],
    rows: rows.map((i) => [
      i.number,
      new Date(i.date).toLocaleDateString("es-EC"),
      i.customer,
      money(i.subtotal),
      money(i.tax),
      money(i.total),
    ]),
    totals: [
      { label: "Facturas", value: String(totals.count) },
      { label: "Base imponible", value: money(totals.subtotal) },
      { label: "IVA", value: money(totals.tax) },
      { label: "Total", value: money(totals.total) },
    ],
    note: INVOICE_NOTE,
  };
}

// Las compras anuladas se listan con su estado, pero no suman en los totales.
export function purchasesReport(data: AppData, range: DateRange | null, generatedAt: string): ReportDocument {
  const rows = inRange(data.purchases, range);
  const counted = rows.filter((p) => p.status !== "Anulada");
  const sum = (pick: (p: (typeof counted)[number]) => number) =>
    Math.round(counted.reduce((s, p) => s + pick(p), 0) * 100) / 100;
  return {
    title: "Reporte de compras",
    period: periodLabel(range),
    generatedAt,
    headers: ["Número", "Fecha", "Proveedor", "Subtotal", "IVA", "Total", "Estado"],
    rows: rows.map((p) => [
      p.number,
      new Date(p.date).toLocaleDateString("es-EC"),
      p.supplier,
      money(p.subtotal),
      money(p.tax),
      money(p.total),
      p.status,
    ]),
    totals: [
      { label: "Compras sin anular", value: String(counted.length) },
      { label: "Subtotal", value: money(sum((p) => p.subtotal)) },
      { label: "IVA", value: money(sum((p) => p.tax)) },
      { label: "Total", value: money(sum((p) => p.total)) },
    ],
  };
}

// Inventario al día de generación (no depende del rango de fechas).
export function inventoryReport(data: AppData, generatedAt: string): ReportDocument {
  const value = Math.round(data.products.reduce((s, p) => s + p.stock * p.price, 0) * 100) / 100;
  return {
    title: "Reporte de inventario",
    period: "Estado al día de generación",
    generatedAt,
    headers: ["Código", "Producto", "Stock", "Precio", "Valor"],
    rows: data.products.map((p) => [p.code, p.name, p.stock, money(p.price), money(p.stock * p.price)]),
    totals: [
      { label: "Productos", value: String(data.products.length) },
      { label: "Valor del inventario", value: money(value) },
    ],
  };
}

// Devuelve false si el navegador bloqueó la ventana de impresión.
export function openReportPdf(doc: ReportDocument): boolean {
  return printReport(buildReportHtml(doc));
}
