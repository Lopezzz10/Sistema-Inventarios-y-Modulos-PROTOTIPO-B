import { activeInvoices, annulInvoice } from "./model"; // NUEVO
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
  const sales = activeInvoices(data).reduce((s, i) => s + i.total, 0);
  return (
    <>
      <PageHeader
        title="Reportes"
        subtitle="Los números que te ayudan a tomar mejores decisiones."
        actions={
          <Button
            variant="outline"
            onClick={() =>
              downloadFile(
                "resumen-eqsoft.csv",
                `Indicador,Valor\nVentas,${sales}\nFacturas,${activeInvoices(data).length}\nValor de inventario,${data.products.reduce((s, p) => s + p.stock * p.price, 0)}`,
              )
            }
          >
            <Download />
            Exportar resumen
          </Button>
        }
      />
      <div className="report-grid">
        <section className="panel report-stat">
          <p>Ventas totales (con IVA)</p>
          <strong className="text-primary">{money(sales)}</strong>
        </section>
        <section className="panel report-stat">
          <p>Facturas registradas</p>
          <strong>{activeInvoices(data).length}</strong>
        </section>
        <section className="panel report-stat">
          <p>Inventario valorado (precio de venta)</p>
          <strong>{money(data.products.reduce((s, p) => s + p.stock * p.price, 0))}</strong>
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
