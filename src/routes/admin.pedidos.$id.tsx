import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  useOrder,
  useOrderItems,
  useOrderHistory,
  useUpdateOrderStatus,
} from "@/hooks/useOrders";
import { useCustomer } from "@/hooks/useCustomers";
import {
  useOrderPayments,
  useOrderShipments,
  useUpdateOrderNotes,
  useUpdateShipmentTracking,
  useCreateManualShipment,
} from "@/hooks/useOrderExtras";
import { ORDER_STATUS_LABELS, type OrderStatus, type OrderAddress } from "@/types/order";
import { verifyMercadoPagoPayment } from "@/lib/payment.functions";
import { buyShippingLabel, refreshShippingStatus } from "@/lib/shipping.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/toast";
import { resolveSnapshotUrl } from "@/utils/media";

export const Route = createFileRoute("/admin/pedidos/$id")({
  component: PedidoDetailPage,
});

const STATUSES: OrderStatus[] = [
  "pending", "paid", "processing", "shipped",
  "delivered", "canceled", "refunded", "payment_failed",
];

function fmtMoney(v: number | null | undefined) {
  return (v ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("pt-BR");
}

function AddressBlock({ a }: { a: OrderAddress | null }) {
  if (!a) return <p className="text-sm text-muted-foreground">Não informado.</p>;
  return (
    <div className="text-sm leading-relaxed">
      {a.name && <div>{a.name}</div>}
      {a.phone && <div className="text-muted-foreground">{a.phone}</div>}
      {(a.street || a.number) && (
        <div>
          {a.street ?? ""}{a.number ? `, ${a.number}` : ""}
          {a.complement ? ` — ${a.complement}` : ""}
        </div>
      )}
      {a.neighborhood && <div>{a.neighborhood}</div>}
      <div>
        {[a.city, a.state].filter(Boolean).join(" - ")}
        {a.cep ? ` · CEP ${a.cep}` : ""}
      </div>
    </div>
  );
}

function PedidoDetailPage() {
  const { id } = Route.useParams();
  const order = useOrder(id);
  const items = useOrderItems(id);
  const history = useOrderHistory(id);
  const payments = useOrderPayments(id);
  const shipments = useOrderShipments(id);
  const customer = useCustomer(order.data?.customer_id ?? undefined);
  const updateStatus = useUpdateOrderStatus();
  const updateNotes = useUpdateOrderNotes();
  const qc = useQueryClient();
  const verifyFn = useServerFn(verifyMercadoPagoPayment);
  const verifyMutation = useMutation({
    mutationFn: (paymentId: string) => verifyFn({ data: { paymentId } }),
    onSuccess: (res) => {
      toast({ title: `Status atualizado: ${res.status}` });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["payments"] });
    },
    onError: (err) =>
      toast({ title: "Erro", description: String(err), variant: "destructive" }),
  });

  const buyFn = useServerFn(buyShippingLabel);
  const refreshFn = useServerFn(refreshShippingStatus);
  const buyMutation = useMutation({
    mutationFn: (orderId: string) => buyFn({ data: { orderId } }),
    onSuccess: (r) => {
      toast({ title: r.trackingCode ? `Etiqueta comprada · ${r.trackingCode}` : "Etiqueta comprada" });
      qc.invalidateQueries({ queryKey: ["shipments"] });
    },
    onError: (err) => toast({ title: "Erro", description: String(err), variant: "destructive" }),
  });
  const refreshMutation = useMutation({
    mutationFn: (shipmentId: string) => refreshFn({ data: { shipmentId } }),
    onSuccess: (r) => {
      toast({ title: `Status: ${r.status}` });
      qc.invalidateQueries({ queryKey: ["shipments"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => toast({ title: "Erro", description: String(err), variant: "destructive" }),
  });

  const updateTracking = useUpdateShipmentTracking();
  const createShipment = useCreateManualShipment();

  const [notes, setNotes] = useState("");
  const [manualTracking, setManualTracking] = useState("");
  useEffect(() => {
    if (order.data) setNotes(order.data.notes ?? "");
  }, [order.data]);

  if (order.isLoading) return <p className="text-sm text-muted-foreground">Carregando…</p>;
  if (!order.data) return <p className="text-sm text-muted-foreground">Pedido não encontrado.</p>;

  const o = order.data;

  return (
    <div className="space-y-6 max-w-6xl">
      <header className="flex items-start justify-between">
        <div>
          <Link to="/admin/pedidos" className="text-xs text-muted-foreground hover:underline">
            ← Voltar para pedidos
          </Link>
          <h1 className="text-2xl font-semibold mt-1">
            Pedido {o.number ?? o.id.slice(0, 8)}
          </h1>
          <p className="text-sm text-muted-foreground">{fmtDate(o.created_at)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge>{ORDER_STATUS_LABELS[o.status] ?? o.status}</Badge>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const txt = [
                `Pedido ${o.number ?? o.id}`,
                `Data: ${fmtDate(o.created_at)}`,
                `Status: ${o.status}`,
                `Cliente: ${o.customer_name ?? ""} ${o.customer_email ?? ""} ${o.customer_phone ?? ""}`,
                `Total: ${fmtMoney(o.total)} (sub ${fmtMoney(o.subtotal)} - desc ${fmtMoney(o.discount_total)} + frete ${fmtMoney(o.shipping_total)})`,
                `Pagamento: ${o.payment_method ?? "—"}`,
              ].join("\n");
              navigator.clipboard.writeText(txt).then(() => toast({ title: "Dados copiados" }));
            }}
          >
            Copiar
          </Button>
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            Imprimir
          </Button>
        </div>
      </header>

      <Card>
        <CardHeader><CardTitle>Alterar status</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <Button
              key={s}
              size="sm"
              variant={o.status === s ? "default" : "outline"}
              disabled={updateStatus.isPending || o.status === s}
              onClick={() =>
                updateStatus.mutate(
                  { id: o.id, status: s },
                  {
                    onSuccess: () => toast({ title: `Status: ${ORDER_STATUS_LABELS[s]}` }),
                    onError: (err) =>
                      toast({ title: "Erro", description: String(err), variant: "destructive" }),
                  },
                )
              }
            >
              {ORDER_STATUS_LABELS[s]}
            </Button>

          ))}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Cliente</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-1">
            <div className="font-medium">{o.customer_name ?? "Sem nome"}</div>
            {o.customer_email && <div className="text-muted-foreground">{o.customer_email}</div>}
            {o.customer_phone && <div className="text-muted-foreground">Tel: {o.customer_phone}</div>}
            {customer.data?.document && (
              <div className="text-muted-foreground">CPF/CNPJ: {customer.data.document}</div>
            )}
            {customer.data && (
              <div className="text-xs text-muted-foreground pt-1">
                Cliente desde {fmtDate(customer.data.created_at)} ·{" "}
                {customer.data.total_orders} pedido(s) · total {fmtMoney(customer.data.total_spent)}
              </div>
            )}
            {o.customer_id && (
              <Link
                to="/admin/clientes/$id"
                params={{ id: o.customer_id }}
                className="text-xs text-primary hover:underline inline-block mt-2"
              >
                Abrir ficha do cliente →
              </Link>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Endereço de entrega</CardTitle></CardHeader>
          <CardContent><AddressBlock a={o.shipping_address} /></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Itens</CardTitle></CardHeader>
        <CardContent className="p-0">
          {items.isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Carregando…</p>
          ) : (items.data ?? []).length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">Sem itens.</p>
          ) : (
            <ul className="divide-y">
              {(items.data ?? []).map((it) => (
                <li key={it.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {resolveSnapshotUrl(it.image_snapshot) ? (
                      <img
                        src={resolveSnapshotUrl(it.image_snapshot)!}
                        alt={it.name_snapshot}
                        className="h-14 w-14 rounded-md object-cover border shrink-0"
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-md bg-muted shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{it.name_snapshot}</div>
                      <div className="text-xs text-muted-foreground">
                        {it.sku_snapshot ?? "—"} · qtd {it.quantity} · {fmtMoney(it.unit_price)} un.
                      </div>
                      {(it.variation_option_id || it.variant_id) && (
                        <div className="text-xs text-muted-foreground">
                          Variação: {it.variation_option_id ?? it.variant_id}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-sm font-medium whitespace-nowrap">{fmtMoney(it.total_price)}</div>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t p-4 text-sm space-y-1">
            <div className="flex justify-between"><span>Subtotal</span><span>{fmtMoney(o.subtotal)}</span></div>
            <div className="flex justify-between"><span>Desconto</span><span>- {fmtMoney(o.discount_total)}</span></div>
            <div className="flex justify-between"><span>Frete</span><span>{fmtMoney(o.shipping_total)}</span></div>
            <div className="flex justify-between font-semibold pt-1 border-t mt-1">
              <span>Total</span><span>{fmtMoney(o.total)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Pagamento</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-2">
            <div>
              Método: <span className="font-medium">{o.payment_method ?? "—"}</span>
            </div>
            {(payments.data ?? []).length === 0 ? (
              <p className="text-muted-foreground">Sem transações registradas.</p>
            ) : (
              <ul className="divide-y">
                {(payments.data ?? []).map((p) => (
                  <li key={p.id} className="py-2 space-y-1">
                    <div className="font-medium">{p.provider ?? "—"} · {p.status ?? "—"}</div>
                    <div className="text-xs text-muted-foreground">
                      {fmtMoney(p.amount)} · {fmtDate(p.created_at)}
                      {p.external_id ? ` · ID ${p.external_id}` : ""}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {p.checkout_url && (
                        <a href={p.checkout_url} target="_blank" rel="noreferrer"
                           className="text-xs text-primary hover:underline">
                          Abrir checkout
                        </a>
                      )}
                      {p.provider === "mercadopago" && p.external_id && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={verifyMutation.isPending}
                          onClick={() => verifyMutation.mutate(p.id)}
                        >
                          {verifyMutation.isPending ? "Verificando..." : "Verificar pagamento"}
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Frete</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-2">
            <div>
              Método: <span className="font-medium">{o.shipping_method ?? "—"}</span>
            </div>
            {(shipments.data ?? []).length === 0 ? (
              <p className="text-muted-foreground">Sem envios registrados.</p>
            ) : (
              <ul className="divide-y">
                {(shipments.data ?? []).map((s) => (
                  <li key={s.id} className="py-2 space-y-1">
                    <div className="font-medium">
                      {s.provider ?? "—"} {s.service_name ? `· ${s.service_name}` : ""}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {s.status ?? "—"}
                      {s.price ? ` · ${fmtMoney(s.price)}` : ""}
                      {s.tracking_code ? ` · rastreio ${s.tracking_code}` : ""}
                      {s.external_id ? ` · ME ${s.external_id}` : ""}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {s.label_url && (
                        <a href={s.label_url} target="_blank" rel="noreferrer"
                           className="text-xs text-primary hover:underline">
                          Abrir etiqueta
                        </a>
                      )}
                      {s.provider === "melhorenvio" && !s.external_id && (
                        <Button
                          size="sm"
                          disabled={buyMutation.isPending}
                          onClick={() => buyMutation.mutate(o.id)}
                        >
                          {buyMutation.isPending ? "Comprando..." : "Comprar etiqueta"}
                        </Button>
                      )}
                      {s.provider === "melhorenvio" && s.external_id && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={refreshMutation.isPending}
                          onClick={() => refreshMutation.mutate(s.id)}
                        >
                          {refreshMutation.isPending ? "Atualizando..." : "Atualizar rastreio"}
                        </Button>
                      )}
                      <form
                        className="flex gap-1 items-center"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const fd = new FormData(e.currentTarget);
                          const code = String(fd.get("code") ?? "").trim();
                          if (!code) return;
                          updateTracking.mutate(
                            { shipmentId: s.id, tracking_code: code, status: "shipped" },
                            {
                              onSuccess: () => {
                                toast({ title: "Rastreio atualizado" });
                                updateStatus.mutate({ id: o.id, status: "shipped" });
                              },
                              onError: (err) =>
                                toast({ title: "Erro", description: String(err), variant: "destructive" }),
                            },
                          );
                        }}
                      >
                        <Input
                          name="code"
                          defaultValue={s.tracking_code ?? ""}
                          placeholder="Código de rastreio"
                          className="h-8 text-xs w-44"
                        />
                        <Button type="submit" size="sm" variant="outline" disabled={updateTracking.isPending}>
                          Salvar rastreio
                        </Button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {(shipments.data ?? []).length === 0 && (
              <form
                className="flex gap-2 pt-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const code = String(fd.get("code") ?? "").trim();
                  if (!code) return;
                  createShipment.mutate(
                    { orderId: o.id, tracking_code: code },
                    {
                      onSuccess: () => {
                        toast({ title: "Enviado · rastreio registrado" });
                        updateStatus.mutate({ id: o.id, status: "shipped" });
                        setManualTracking("");
                      },
                      onError: (err) =>
                        toast({ title: "Erro", description: String(err), variant: "destructive" }),
                    },
                  );
                }}
              >
                <Input
                  name="code"
                  value={manualTracking}
                  onChange={(e) => setManualTracking(e.target.value)}
                  placeholder="Código de rastreio (manual)"
                  className="h-8 text-xs"
                />
                <Button type="submit" size="sm" disabled={createShipment.isPending}>
                  Marcar como enviado
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Observações</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            placeholder="Notas internas sobre o pedido…"
          />
          <Button
            size="sm"
            disabled={updateNotes.isPending}
            onClick={() =>
              updateNotes.mutate(
                { id: o.id, notes },
                {
                  onSuccess: () => toast({ title: "Observações salvas" }),
                  onError: (err) =>
                    toast({ title: "Erro", description: String(err), variant: "destructive" }),
                },
              )
            }
          >
            Salvar observações
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Histórico de status</CardTitle></CardHeader>
        <CardContent className="p-0">
          {history.isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Carregando…</p>
          ) : (history.data ?? []).length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">Sem alterações registradas.</p>
          ) : (
            <ul className="divide-y">
              {(history.data ?? []).map((h) => (
                <li key={h.id} className="px-4 py-2 text-sm">
                  <div>
                    {h.old_status ? `${h.old_status} → ` : ""}
                    <span className="font-medium">{h.new_status}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">{fmtDate(h.created_at)}</div>
                  {h.note && <div className="text-xs mt-1">{h.note}</div>}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
