import { useState } from "react"; // NUEVO
import { toast } from "sonner"; // NUEVO
import { Input } from "@/components/ui/input"; // NUEVO
import { activeInvoices, annulInvoice, dateRangeError, filterByDateRange, invoiceTotals, monthRange } from "./model"; // NUEVO
import { inventoryReport, openReportPdf, purchasesReport, salesReport, type DateRange } from "./report-exports"; // NUEVO
import type { ReportDocument } from "./report-pdf"; // NUEVO
import { toast as annulToast } from "sonner"; // NUEVO
import { Download, FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEqsoft } from "./store";
import { money } from "./model";
import { PageHeader } from "./page";
import { SalesChart } from "./dashboard";
import { downloadFile, csv } from "./products";
export function Documents() {
  const { data, setData } = useEqsoft();
  // NUEVO: anula la factura y devuelve el stock al inventario
  const annul = (id: string, number: string) => {
    try {
      setData(annulInvoice(data, id));
      annulToast.success(`Factura ${number} anulada`, { description: "El stock de los productos se devolvió al inventario." });
    } catch (error) {
      annulToast.error(error instanceof Error ? error.message : "No se pudo anular la factura.");
    }
  };
  return (
    <>
      <PageHeader
        title="Facturas electrónicas"
        subtitle="Comprobantes generados en el punto de venta. Todos son simulados."
        actions={
          <>
          <Button
            variant="outline"
            onClick={() => {
              if (!openReportPdf(salesReport(data, null, new Date().toLocaleString("es-EC")))) // NUEVO: PDF de facturas
                toast.error("El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes para este sitio.");
            }}
          >
            <Download />
            Exportar PDF
          </Button>
          <Button
            variant="outline"
            disabled={!activeInvoices(data).length}
            onClick={() =>
              downloadFile(
                "facturas.csv",
                "Número,Fecha,Cliente,Subtotal,IVA,Total\n" +
                  activeInvoices(data)
                    .map((i) =>
                      [
                        i.number,
                        new Date(i.date).toLocaleDateString("es-EC"),
                        i.customer,
                        i.subtotal,
                        i.tax,
                        i.total,
                      ]
                        .map(csv)
                        .join(","),
                    )
                    .join("\n"),
              )
            }
          >
            <Download />
            Exportar
          </Button>
          </>
        }
      />
      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Número de factura</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Subtotal</th>
                <th>IVA 15%</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {data.invoices.map((i) => (
                <tr key={i.id}>
                  <td>{i.number}</td>
                  <td>{new Date(i.date).toLocaleDateString("es-EC")}</td>
                  <td>{i.customer}</td>
                  <td>{money(i.subtotal)}</td>
                  <td>{money(i.tax)}</td>
                  <td className="font-semibold">{money(i.total)}</td>
                  <td>
                    <span className="status">{i.status === "Anulada" ? "Anulada" : "Autorizada · Simulado"}</span>
                  </td>
                  <td>
                    {i.status !== "Anulada" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => annul(i.id, i.number)}
                        aria-label={`Anular factura ${i.number}`}
                      >
                        Anular
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!activeInvoices(data).length && (
          <div className="empty-state">
            <FileCheck2 size={35} />
            <h3>Aún no hay facturas</h3>
            <p>Las ventas que factures aparecerán aquí.</p>
          </div>
        )}
        <div className="table-foot">
          {activeInvoices(data).length} comprobantes · Sin validez tributaria
        </div>
      </section>
    </>
  );
}
export function Reports() {
  const { data } = useEqsoft();
  const [range, setRange] = useState(() => monthRange()); // NUEVO: el rango afecta a ventas, compras y PDF
  const rangeError = dateRangeError(range.from, range.to);
  const validRange: DateRange | null = rangeError ? null : range;
  const sales = invoiceTotals(validRange ? filterByDateRange(data.invoices, range.from, range.to) : []);
  const generatedAt = new Date().toLocaleString("es-EC");
  const inventoryValue = data.products.reduce((s, p) => s + p.stock * p.price, 0);
  const pdf = (doc: ReportDocument) => {
    if (!openReportPdf(doc)) toast.error("El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes para este sitio.");
  };
  return (
    <>
      <PageHeader
        title="Reportes"
        subtitle="Los números que te ayudan a tomar mejores decisiones."
        actions={
          <div className="flex flex-wrap justify-end gap-2">{/* NUEVO: los botones se ajustan en pantallas de 768 px */}
            <Button
              variant="outline"
              onClick={() =>
                downloadFile(
                  "resumen-eqsoft.csv",
                  `Indicador,Valor\nVentas,${sales.total}\nFacturas,${sales.count}\nValor de inventario,${inventoryValue}`,
                )
              }
            >
              <Download />
              Exportar resumen
            </Button>
            <Button variant="outline" disabled={!validRange} onClick={() => validRange && pdf(salesReport(data, validRange, generatedAt))}>
              <Download />
              PDF · Ventas
            </Button>
            <Button variant="outline" disabled={!validRange} onClick={() => validRange && pdf(purchasesReport(data, validRange, generatedAt))}>
              <Download />
              PDF · Compras
            </Button>
            <Button variant="outline" onClick={() => pdf(inventoryReport(data, generatedAt))}>
              <Download />
              PDF · Inventario
            </Button>
          </div>
        }
      />
      <div className="filter-bar">
        <label>Desde<Input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></label>
        <label>Hasta<Input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></label>
        <Button variant="outline" onClick={() => setRange(monthRange())}>Mes en curso</Button>
      </div>
      {rangeError && <p role="alert" className="text-sm text-destructive">{rangeError}</p>}
      <div className="report-grid">
        <section className="panel report-stat">
          <p>Ventas totales (con IVA)</p>
          <strong className="text-primary">{money(sales.total)}</strong>
        </section>
        <section className="panel report-stat">
          <p>Facturas registradas</p>
          <strong>{sales.count}</strong>
        </section>
        <section className="panel report-stat">
          <p>Inventario valorado (precio de venta)</p>
          <strong>{money(inventoryValue)}</strong>
        </section>
      </div>
      <SalesChart real />
      <section className="panel mt-6">
        <div className="panel-heading pb-4">
          <h2>Inventario valorado</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Stock</th>
                <th>Precio unitario</th>
                <th>Valor total</th>
              </tr>
            </thead>
            <tbody>
              {data.products.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.stock}</td>
                  <td>{money(p.price)}</td>
                  <td className="font-semibold">{money(p.stock * p.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
