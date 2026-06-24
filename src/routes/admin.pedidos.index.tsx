import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useOrders } from "@/hooks/useOrders";
import type { OrderStatus } from "@/types/order";
import { ORDER_STATUS_LABELS } from "@/types/order";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";


export const Route = createFileRoute("/admin/pedidos/")({
  component: PedidosPage,
});

const STATUS_TABS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "pending", label: "Pendentes" },
  { value: "paid", label: "Pagos" },
  { value: "processing", label: "Em separação" },
  { value: "shipped", label: "Enviados" },
  { value: "delivered", label: "Entregues" },
  { value: "canceled", label: "Cancelados" },
  { value: "refunded", label: "Reembolsados" },
  { value: "payment_failed", label: "Falha pagamento" },
];

const STATUS_VARIANT: Record<OrderStatus, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary",
  paid: "default",
  processing: "default",
  shipped: "default",
  delivered: "default",
  canceled: "destructive",
  refunded: "destructive",
  payment_failed: "destructive",
};

function fmtMoney(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("pt-BR");
}

function PedidosPage() {
  const [tab, setTab] = useState<OrderStatus | "all">("all");
  const { data, isLoading } = useOrders(tab === "all" ? {} : { status: tab });
  const orders = data ?? [];

  return (
    <div className="space-y-6 max-w-6xl">
      <header>
        <h1 className="text-2xl font-semibold">Pedidos</h1>
        <p className="text-sm text-muted-foreground">
          Gerencie pedidos por status, veja detalhes e altere o andamento.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 border-b pb-2">
        {STATUS_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            className={`px-3 py-1.5 text-sm rounded-md transition ${
              tab === t.value
                ? "bg-accent text-accent-foreground"
                : "hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Carregando…</p>
          ) : orders.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">Nenhum pedido encontrado.</p>
          ) : (
            <ul className="divide-y">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link
                    to="/admin/pedidos/$id"
                    params={{ id: o.id }}
                    className="flex items-center justify-between px-4 py-3 hover:bg-accent"
                  >
                    <div>
                      <div className="font-medium text-sm">
                        {o.number ?? o.id.slice(0, 8)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {o.customer_name ?? o.customer_email ?? "Sem cliente"} ·{" "}
                        {fmtDate(o.created_at)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium">{fmtMoney(o.total)}</span>
                      <Badge variant={STATUS_VARIANT[o.status]}>{ORDER_STATUS_LABELS[o.status] ?? o.status}</Badge>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
