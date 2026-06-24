import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuthUser } from "@/hooks/useAuth";
import { listMyOrders } from "@/lib/orders.functions";
import { OrderStatusBadge } from "@/components/shop/OrderStatusBadge";
import { formatBRL } from "@/utils/format";

export const Route = createFileRoute("/_shop/meus-pedidos")({
  head: () => ({
    meta: [
      { title: "Meus pedidos" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyOrdersPage,
});

function MyOrdersPage() {
  const { user, loading } = useAuthUser();
  const fetchFn = useServerFn(listMyOrders);
  const q = useQuery({
    queryKey: ["my-orders", user?.id],
    queryFn: () => fetchFn(),
    enabled: !!user,
  });

  if (loading) return <div className="py-12 text-center text-sm text-muted-foreground">Carregando…</div>;

  if (!user) {
    return (
      <div className="mx-auto max-w-md space-y-3 py-16 text-center">
        <h1 className="text-xl font-bold">Você não está conectado</h1>
        <p className="text-sm text-muted-foreground">
          Para ver seus pedidos, acesse <Link to="/minha-conta" className="underline">Minha conta</Link> e
          acompanhe pelo número do pedido.
        </p>
      </div>
    );
  }

  const orders = q.data ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-4 py-6">
      <h1 className="text-2xl font-bold">Meus pedidos</h1>
      {q.isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}
      {!q.isLoading && orders.length === 0 && (
        <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
          Você ainda não tem pedidos.
        </p>
      )}
      <ul className="divide-y rounded-xl border bg-card">
        {orders.map((o) => (
          <li key={o.number} className="flex flex-wrap items-center gap-3 p-4">
            <div className="flex-1">
              <p className="font-mono text-sm font-semibold">{o.number}</p>
              <p className="text-xs text-muted-foreground">
                {new Date(o.created_at).toLocaleDateString("pt-BR")} · {o.item_count} {o.item_count === 1 ? "item" : "itens"}
              </p>
            </div>
            <span className="text-sm font-semibold">{formatBRL(o.total)}</span>
            <OrderStatusBadge status={o.status} />
            <Link
              to="/meus-pedidos/$number"
              params={{ number: o.number }}
              className="rounded-md border px-3 py-1.5 text-xs hover:bg-muted"
            >
              Ver
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
