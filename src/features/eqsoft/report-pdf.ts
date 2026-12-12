// NUEVO ARCHIVO: reportes imprimibles en PDF desde el navegador (RF-09).
// Sin servidor y sin dependencias: se abre una ventana con el reporte y el diálogo de impresión del navegador,
// donde se elige "Guardar como PDF". El archivo lo produce el navegador, no la aplicación.

export interface ReportDocument {
  title: string;
  period: string;
  generatedAt: string;
  headers: string[];
  rows: (string | number)[][];
  totals: { label: string; value: string }[];
  note?: string;
}

const escapeHtml = (value: string | number) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// HTML autocontenido, sin scripts ni recursos externos, con estilos de impresión en A4.
export function buildReportHtml(doc: ReportDocument): string {
  const colspan = Math.max(doc.headers.length, 1);
  const body = doc.rows.length
    ? doc.rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`).join("")
    : `<tr><td colspan="${colspan}" class="empty">Sin registros en el período.</td></tr>`;
  const totals = doc.totals.map((t) => `<tr><th>${escapeHtml(t.label)}</th><td>${escapeHtml(t.value)}</td></tr>`).join("");
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${escapeHtml(doc.title)} · EQSOFT</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 11px; }
  header { border-bottom: 2px solid #111; margin-bottom: 12px; padding-bottom: 8px; }
  .brand { font-size: 18px; font-weight: 800; letter-spacing: 1px; }
  h1 { font-size: 16px; margin: 6px 0 2px; }
  header p { margin: 2px 0; color: #444; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th, td { border-bottom: 1px solid #ddd; padding: 5px 6px; text-align: left; }
  thead th { background: #f2f2f2; }
  td.empty { text-align: center; color: #666; padding: 16px; }
  table.totals { width: 45%; margin-left: auto; margin-top: 14px; }
  table.totals th { background: #f2f2f2; }
  .note { margin-top: 14px; font-style: italic; color: #444; }
</style>
</head>
<body>
<header>
  <div class="brand">EQSOFT</div>
  <h1>${escapeHtml(doc.title)}</h1>
  <p>Período: ${escapeHtml(doc.period)}</p>
  <p>Fecha de generación: ${escapeHtml(doc.generatedAt)}</p>
</header>
<table>
  <thead><tr>${doc.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
  <tbody>${body}</tbody>
</table>
<table class="totals">${totals}</table>
${doc.note ? `<p class="note">${escapeHtml(doc.note)}</p>` : ""}
</body>
</html>`;
}

// Abre el reporte en una ventana nueva y lanza el diálogo de impresión. false si el navegador bloqueó la ventana.
export function printReport(html: string): boolean {
  const win = window.open("", "_blank");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  setTimeout(() => {
    win.focus();
    win.print();
  }, 300);
  return true;
}
