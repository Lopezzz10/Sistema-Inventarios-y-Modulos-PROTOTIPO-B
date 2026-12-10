// NUEVO ARCHIVO: apertura y cierre de caja. Las ventas sólo se facturan con una caja abierta.
import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Inbox, LockOpen, Lock, Wallet, CreditCard, Landmark, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "./page";
import { useEqsoft } from "./store";
import { useAuth } from "./auth";
import { cashMovementTotals, registerCashMovement, removeCashMovement, type CashMovement } from "./model"; // NUEVO
import {
  money,
  openCashRegister,
  openCashSession,
  closeCashRegister,
  cashExpensesOf,
  expectedCash,
  salesByMethod,
  type CashSession,
} from "./model";
import type { Tone } from "./data-screen";

function Kpi({ tone, value, label, icon }: { tone: Tone; value: string; label: string; icon: ReactNode }) {
  return (
    <div className={`kpi-card tone-${tone}`}>
      <div>
        <strong>{value}</strong>
        <p>{label}</p>
      </div>
      {icon}
    </div>
  );
}

const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString("es-EC", { dateStyle: "short", timeStyle: "short" });

const linkTo = (slug: string, text: string) => (
  <Link to="/modulo/$slug" params={{ slug }} className="text-primary underline">
    {text}
  </Link>
);

/* ------------------------------------------------------------------ */
/* Ventas → Apertura de caja                                           */
/* ------------------------------------------------------------------ */

export function CashOpening() {
  const { data, setData } = useEqsoft();
  const { user } = useAuth();
  const [amount, setAmount] = useState("");
  const session = openCashSession(data);

  const open = () => {
    try {
      setData(openCashRegister(data, user?.name ?? "", Number(amount)));
      setAmount("");
      toast.success("Caja abierta", { description: "Ya puedes facturar ventas." });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo abrir la caja.");
    }
  };

  if (session) {
    const sales = salesByMethod(data, session.id);
    return (
      <>
        <PageHeader title="Apertura de Caja" subtitle="La caja está abierta y lista para facturar" />
        <div className="kpi-grid">
          <Kpi tone="green" value={money(session.openingAmount)} label="Monto inicial" icon={<Wallet />} />
          <Kpi tone="blue" value={money(sales.Efectivo)} label="Ventas en efectivo" icon={<Wallet />} />
          <Kpi tone="celeste" value={money(sales.Tarjeta + sales.Transferencia)} label="Tarjeta y transferencia" icon={<CreditCard />} />
        </div>
        <section className="panel p-4 space-y-2 text-sm">
          <p>
            <b>{session.number}</b> abierta el {fechaHora(session.openedAt)} por {session.openedBy}.
          </p>
          <p>
            Cuando termines el turno, realiza el {linkTo("ventas-cierre", "cierre de caja")} para contar el efectivo.
          </p>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Apertura de Caja" subtitle="Registra el efectivo inicial para empezar a vender" />
      <section className="panel p-4 space-y-4 max-w-md">
        <div className="flex items-center gap-2 text-sm">
          <LockOpen className="text-primary" size={18} /> No hay caja abierta. Las ventas están bloqueadas hasta abrirla.
        </div>
        <label className="text-xs font-medium grid gap-2">
          Responsable
          <Input value={user?.name ?? ""} readOnly />
        </label>
        <label className="text-xs font-medium grid gap-2">
          Monto inicial en efectivo (USD)
          <Input
            type="number"
            min={0}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-label="Monto inicial en efectivo"
          />
        </label>
        <Button onClick={open} disabled={amount === ""}>
          <LockOpen /> Abrir caja
        </Button>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Ventas → Cierre de caja                                             */
/* ------------------------------------------------------------------ */

export function CashClosing() {
  const { data, setData } = useEqsoft();
  const { user } = useAuth();
  const [counted, setCounted] = useState("");
  const session = openCashSession(data);
  const closed = data.cashSessions.filter((s) => s.status === "Cerrada");

  if (!session) {
    return (
      <>
        <PageHeader title="Cierre de Caja" subtitle="Compara el efectivo esperado con el contado" />
        <section className="panel">
          <div className="empty-state">
            <Inbox />
            <h3>No hay caja abierta</h3>
            <p>{linkTo("ventas-apertura", "Abre una caja")} para registrar ventas y cerrarla después.</p>
          </div>
        </section>
        <HistoryTable sessions={closed} />
      </>
    );
  }

  const sales = salesByMethod(data, session.id);
  const expected = expectedCash(data, session);
  const movements = cashMovementTotals(data, session.id); // NUEVO
  const countedValue = Number(counted);
  const preview = counted === "" ? null : countedValue - expected;

  const close = () => {
    try {
      const result = closeCashRegister(data, user?.name ?? "", countedValue);
      const diff = result.cashSessions.find((s) => s.id === session.id)?.difference ?? 0;
      setData(result);
      setCounted("");
      toast.success("Caja cerrada", {
        description:
          diff === 0
            ? "El efectivo contado coincide con el esperado."
            : `Diferencia de ${money(diff)} ${diff > 0 ? "a favor" : "en contra"}.`,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo cerrar la caja.");
    }
  };

  return (
    <>
      <PageHeader title="Cierre de Caja" subtitle={`${session.number} · abierta por ${session.openedBy}`} />
      <div className="kpi-grid">
        <Kpi tone="blue" value={money(session.openingAmount)} label="Monto inicial" icon={<Landmark />} />
        <Kpi tone="green" value={money(sales.Efectivo)} label="Ventas en efectivo" icon={<Wallet />} />
        <Kpi tone="celeste" value={money(sales.Tarjeta)} label="Ventas con tarjeta" icon={<CreditCard />} />
        <Kpi tone="orange" value={money(sales.Transferencia)} label="Ventas por transferencia" icon={<CreditCard />} />
      </div>
      <section className="panel p-4 space-y-4 max-w-md">
        <p className="text-sm">
          Gastos pagados en efectivo: <b>{money(cashExpensesOf(data, session.id))}</b> {/* NUEVO */}
        </p>
        <p className="text-sm">
          {/* NUEVO: ingresos y retiros manuales de la caja */}
          Ingresos manuales: <b>{money(movements.ingresos)}</b> · Retiros: <b>{money(movements.retiros)}</b>
        </p>
        <p className="text-sm">
          Efectivo esperado en caja: <b>{money(expected)}</b>
        </p>
        <label className="text-xs font-medium grid gap-2">
          Efectivo contado (USD)
          <Input
            type="number"
            min={0}
            step="0.01"
            value={counted}
            onChange={(e) => setCounted(e.target.value)}
            aria-label="Efectivo contado"
          />
        </label>
        {preview !== null && (
          <p className={`text-sm ${preview === 0 ? "" : preview < 0 ? "text-destructive" : ""}`}>
            Diferencia: <b>{money(preview)}</b>
            {preview === 0 ? " · cuadra" : preview < 0 ? " · faltante" : " · sobrante"}
          </p>
        )}
        <Button onClick={close} disabled={counted === "" || !Number.isFinite(countedValue)}>
          <Lock /> Cerrar caja
        </Button>
      </section>
      <HistoryTable sessions={closed} />
    </>
  );
}

function HistoryTable({ sessions }: { sessions: CashSession[] }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Cajas cerradas</h2>
          <p>Historial de cierres con su diferencia</p>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Caja</th>
              <th>Apertura</th>
              <th>Cierre</th>
              <th>Responsable</th>
              <th>Esperado</th>
              <th>Contado</th>
              <th>Diferencia</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.id}>
                <td>{s.number}</td>
                <td>{fechaHora(s.openedAt)}</td>
                <td>{s.closedAt ? fechaHora(s.closedAt) : "—"}</td>
                <td>{s.closedBy ?? s.openedBy}</td>
                <td>{money(s.expectedAmount ?? 0)}</td>
                <td>{money(s.countedAmount ?? 0)}</td>
                <td>{money(s.difference ?? 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!sessions.length && (
        <div className="empty-state">
          <Inbox />
          <h3>Aún no hay cajas cerradas</h3>
        </div>
      )}
    </section>
  );
}

/* NUEVO: movimientos manuales de caja (RF-08) */
export function CashMovements() {
  const { data, setData } = useEqsoft();
  const { user } = useAuth();
  const [tipo, setTipo] = useState<CashMovement["tipo"]>("Ingreso");
  const [monto, setMonto] = useState("");
  const [motivo, setMotivo] = useState("");
  const session = openCashSession(data);

  if (!session) {
    return (
      <>
        <PageHeader title="Movimientos de Caja" subtitle="Ingresos y retiros manuales de efectivo" />
        <section className="panel">
          <div className="empty-state">
            <Inbox />
            <h3>No hay caja abierta</h3>
            <p>{linkTo("ventas-apertura", "Abre una caja")} para registrar movimientos.</p>
          </div>
        </section>
      </>
    );
  }

  const totals = cashMovementTotals(data, session.id);
  const list = data.cashMovements.filter((m) => m.sessionId === session.id);

  const save = () => {
    try {
      setData(registerCashMovement(data, { tipo, monto: Number(monto), motivo, responsable: user?.name ?? "" }));
      setMonto("");
      setMotivo("");
      toast.success("Movimiento registrado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo registrar el movimiento.");
    }
  };

  const remove = (id: string) => {
    try {
      setData(removeCashMovement(data, id));
      toast.success("Movimiento eliminado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo eliminar el movimiento.");
    }
  };

  return (
    <>
      <PageHeader title="Movimientos de Caja" subtitle={`${session.number} · abierta por ${session.openedBy}`} />
      <div className="kpi-grid">
        <Kpi tone="green" value={money(totals.ingresos)} label="Ingresos manuales" icon={<Wallet />} />
        <Kpi tone="orange" value={money(totals.retiros)} label="Retiros" icon={<Wallet />} />
      </div>
      <section className="panel p-4 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-medium grid gap-2">
            Tipo
            <select className="native-select" value={tipo} onChange={(e) => setTipo(e.target.value as CashMovement["tipo"])}>
              <option>Ingreso</option>
              <option>Retiro</option>
            </select>
          </label>
          <label className="text-xs font-medium grid gap-2">
            Monto (USD)
            <Input type="number" min={0} step="0.01" value={monto} onChange={(e) => setMonto(e.target.value)} />
          </label>
          <label className="text-xs font-medium grid gap-2">
            Motivo
            <Input value={motivo} maxLength={120} onChange={(e) => setMotivo(e.target.value)} />
          </label>
          <Button onClick={save} disabled={!monto || !motivo.trim()}>
            Registrar movimiento
          </Button>
        </div>
      </section>
      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Acción</th>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Motivo</th>
                <th>Responsable</th>
                <th>Monto</th>
              </tr>
            </thead>
            <tbody>
              {list.map((m) => (
                <tr key={m.id}>
                  <td>
                    <Button size="icon" className="tone-red border-0 h-7 w-7" title="Eliminar" aria-label={`Eliminar movimiento ${m.motivo}`} onClick={() => remove(m.id)}>
                      <Trash2 />
                    </Button>
                  </td>
                  <td>{new Date(m.fecha).toLocaleString("es-EC")}</td>
                  <td>{m.tipo}</td>
                  <td>{m.motivo}</td>
                  <td>{m.responsable}</td>
                  <td>{money(m.monto)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!list.length && (
          <div className="empty-state">
            <h3>No hay movimientos en esta caja</h3>
          </div>
        )}
      </section>
    </>
  );
}

export const cashConnectedScreens: Record<string, () => ReactNode> = {
  "ventas-movimientos": CashMovements, // NUEVO: reemplaza la tabla de ejemplo
  "ventas-apertura": CashOpening,
  "ventas-cierre": CashClosing,
};
