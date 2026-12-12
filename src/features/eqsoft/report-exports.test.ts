// NUEVO ARCHIVO: reportes PDF de ventas, compras e inventario (RF-09).
import { describe, expect, it } from "vitest";
import { initialData, invoiceTotals, filterInvoicesByDate, money, type AppData, type Invoice } from "./model";
import { INVOICE_NOTE, inventoryReport, periodLabel, purchasesReport, salesReport } from "./report-exports";
import { buildReportHtml } from "./report-pdf";

const factura = (id: string, date: Date, subtotal: number, tax: number, status?: "Anulada"): Invoice => ({
  id,
  number: `001-001-${id}`,
  date: date.toISOString(),
  customer: "Cliente",
  items: [],
  subtotal,
  tax,
  total: subtotal + tax,
  ...(status ? { status } : {}),
});

const conFacturas = (): AppData => ({
  ...initialData,
  invoices: [
    factura("a", new Date(2026, 10, 30, 12), 500, 75), // fuera del rango
    factura("b", new Date(2026, 11, 2, 12), 100, 15),
    factura("c", new Date(2026, 11, 20, 12), 200, 30),
    factura("d", new Date(2026, 11, 21, 12), 999, 149.85, "Anulada"), // anulada: no suma
  ],
});

const diciembre = { from: "2026-12-01", to: "2026-12-31" };

describe("Reporte de ventas en PDF", () => {
  it("tiene los mismos totales que la pantalla para el mismo rango", () => {
    const data = conFacturas();
    const doc = salesReport(data, diciembre, "10/12/2026 10:00");
    const pantalla = invoiceTotals(filterInvoicesByDate(data.invoices, diciembre.from, diciembre.to));
    expect(doc.totals.find((t) => t.label === "Total")!.value).toBe(money(pantalla.total));
    expect(doc.totals.find((t) => t.label === "Facturas")!.value).toBe(String(pantalla.count));
    expect(doc.rows).toHaveLength(2); // solo las dos de diciembre no anuladas
  });

  it("excluye las anuladas y las facturas fuera del rango", () => {
    const doc = salesReport(conFacturas(), diciembre, "x");
    const numeros = doc.rows.map((r) => r[0]);
    expect(numeros).toEqual(["001-001-b", "001-001-c"]);
  });

  it("incluye la nota de comprobantes simulados", () => {
    expect(salesReport(conFacturas(), diciembre, "x").note).toBe(INVOICE_NOTE);
    expect(buildReportHtml(salesReport(conFacturas(), diciembre, "x"))).toContain("Comprobantes simulados, sin validez tributaria");
  });

  it("el período se muestra con formato día/mes/año", () => {
    expect(periodLabel(diciembre)).toBe("Del 01/12/2026 al 31/12/2026");
    expect(periodLabel(null)).toBe("Todas las fechas");
  });
});

describe("Reporte de compras en PDF", () => {
  it("las compras anuladas no suman en los totales pero sí aparecen con su estado", () => {
    const data: AppData = {
      ...initialData,
      purchases: [
        { id: "p1", number: "C-1", date: new Date(2026, 11, 3, 12).toISOString(), supplier: "Proveedor A", supplierId: "s1", items: [], subtotal: 100, tax: 15, total: 115, status: "Pagada" },
        { id: "p2", number: "C-2", date: new Date(2026, 11, 4, 12).toISOString(), supplier: "Proveedor B", supplierId: "s2", items: [], subtotal: 50, tax: 7.5, total: 57.5, status: "Anulada" },
      ],
    };
    const doc = purchasesReport(data, diciembre, "x");
    expect(doc.rows).toHaveLength(2);
    expect(doc.rows[1]![6]).toBe("Anulada");
    expect(doc.totals.find((t) => t.label === "Total")!.value).toBe(money(115));
  });
});

describe("Reporte de inventario en PDF", () => {
  it("el valor total es la suma de stock por precio de cada producto", () => {
    const data = initialData;
    const esperado = data.products.reduce((s, p) => s + p.stock * p.price, 0);
    const doc = inventoryReport(data, "x");
    expect(doc.totals.find((t) => t.label === "Valor del inventario")!.value).toBe(money(Math.round(esperado * 100) / 100));
    expect(doc.rows).toHaveLength(data.products.length);
  });
});

describe("HTML del reporte", () => {
  it("incluye encabezado EQSOFT, período, fecha de generación, tabla y totales", () => {
    const html = buildReportHtml(salesReport(conFacturas(), diciembre, "10/12/2026 10:00"));
    expect(html).toContain("EQSOFT");
    expect(html).toContain("Período: Del 01/12/2026 al 31/12/2026");
    expect(html).toContain("Fecha de generación: 10/12/2026 10:00");
    expect(html).toContain("<table");
    expect(html).toContain("Base imponible");
  });

  it("escapa el contenido de los datos (no ejecuta HTML del cliente)", () => {
    const doc = {
      title: "Prueba",
      period: "p",
      generatedAt: "g",
      headers: ["Nombre"],
      rows: [["<script>alert(1)</script>"]],
      totals: [],
    };
    const html = buildReportHtml(doc);
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
  });

  it("un rango sin registros muestra un mensaje de tabla vacía", () => {
    const html = buildReportHtml(salesReport(conFacturas(), { from: "2025-01-01", to: "2025-01-31" }, "x"));
    expect(html).toContain("Sin registros en el período.");
  });
});
