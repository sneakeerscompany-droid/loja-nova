import { formatBRL } from "@/utils/format";
import { resolveSnapshotUrl } from "@/utils/media";
import { OrderStatusBadge } from "./OrderStatusBadge";
import type { PublicOrderView } from "@/lib/orders.functions";

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  pix: "Pix",
  credit_card: "Cartão de crédito",
  debit_card: "Cartão de débito",
  boleto: "Boleto",
  bank_transfer: "Transferência bancária",
  mercadopago: "Mercado Pago",
  account_money: "Saldo Mercado Pago",
  ticket: "Boleto",
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: "Pendente",
  in_process: "Em análise",
  approved: "Aprovado",
  authorized: "Autorizado",
  rejected: "Recusado",
  cancelled: "Cancelado",
  canceled: "Cancelado",
  refunded: "Reembolsado",
  charged_back: "Estornado",
  failed: "Falhou",
};

const SHIPMENT_STATUS_LABELS: Record<string, string> = {
  pending: "Pendente",
  posted: "Postado",
  in_transit: "Em trânsito",
  out_for_delivery: "Saiu para entrega",
  delivered: "Entregue",
  returned: "Devolvido",
  canceled: "Cancelado",
  cancelled: "Cancelado",
  failed: "Falhou",
};

const tr = (map: Record<string, string>, v?: string | null) =>
  v ? (map[v.toLowerCase()] ?? v) : "—";


export function OrderSummary({ order }: { order: PublicOrderView }) {
  const addr = order.shipping_address;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div>
          <p className="text-xs text-muted-foreground">Pedido</p>
          <p className="text-lg font-mono font-bold">{order.number}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="text-sm font-bold uppercase tracking-wide">Itens</h2>
        <ul className="divide-y text-sm">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-center gap-3 py-2">
              {resolveSnapshotUrl(i.image_snapshot) && (
                <img src={resolveSnapshotUrl(i.image_snapshot)!} alt="" className="h-12 w-12 rounded border object-cover" />
              )}
              <div className="flex-1">
                <p className="font-medium">{i.name_snapshot}</p>
                <p className="text-xs text-muted-foreground">
                  {i.quantity} × {formatBRL(i.unit_price)}
                </p>
              </div>
              <span className="font-medium">{formatBRL(i.total_price)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-1 border-t pt-3 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatBRL(order.subtotal)}</span></div>
          {order.discount_total > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Desconto {order.coupon_code ? `(${order.coupon_code})` : ""}</span>
              <span>-{formatBRL(order.discount_total)}</span>
            </div>
          )}
          {order.shipping_total > 0 && (
            <div className="flex justify-between">
              <span>Frete{order.shipping_method ? ` (${order.shipping_method})` : ""}</span>
              <span>{formatBRL(order.shipping_total)}</span>
            </div>
          )}
          <div className="flex justify-between border-t pt-2 text-base font-bold">
            <span>Total</span>
            <span>{formatBRL(order.total)}</span>
          </div>
        </div>
      </section>

      {(order.payment || order.payment_method) && (
        <section className="space-y-1 rounded-xl border bg-card p-4 text-sm">
          <h2 className="text-sm font-bold uppercase tracking-wide">Pagamento</h2>
          <p>{tr(PAYMENT_METHOD_LABELS, order.payment?.method ?? order.payment_method)}</p>
          {order.payment?.status && (
            <p className="text-xs text-muted-foreground">Status: {tr(PAYMENT_STATUS_LABELS, order.payment.status)}</p>
          )}
        </section>
      )}

      {order.shipment && (
        <section className="space-y-1 rounded-xl border bg-card p-4 text-sm">
          <h2 className="text-sm font-bold uppercase tracking-wide">Frete</h2>
          <p>{order.shipment.service_name ?? order.shipping_method ?? "—"}</p>
          {order.shipment.tracking_code && (
            <p className="text-xs">
              Rastreio: <span className="font-mono">{order.shipment.tracking_code}</span>
            </p>
          )}
          {order.shipment.status && (
            <p className="text-xs text-muted-foreground">Status: {tr(SHIPMENT_STATUS_LABELS, order.shipment.status)}</p>
          )}
        </section>
      )}

      {addr && (
        <section className="space-y-1 rounded-xl border bg-card p-4 text-sm">
          <h2 className="text-sm font-bold uppercase tracking-wide">Entrega</h2>
          <p>{addr.name}</p>
          <p className="text-muted-foreground">
            {addr.street}, {addr.number}
            {addr.complement ? ` — ${addr.complement}` : ""}
          </p>
          <p className="text-muted-foreground">
            {addr.neighborhood} · {addr.city}/{addr.state} · CEP {addr.cep}
          </p>
        </section>
      )}
    </div>
  );
}
