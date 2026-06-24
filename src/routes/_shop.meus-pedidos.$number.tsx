import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuthUser } from "@/hooks/useAuth";
import { getMyOrderByNumber } from "@/lib/orders.functions";
import { OrderSummary } from "@/components/shop/OrderSummary";
import { OrderActions } from "@/components/shop/OrderActions";

export const Route = createFileRoute("/_shop/meus-pedidos/$number")({
  head: ({ params }) => ({
    meta: [
      { title: `Pedido ${params.number}` },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyOrderDetailPage,
});

function MyOrderDetailPage() {
  const { number } = Route.useParams();
  const decoded = decodeURIComponent(number);
  const { user, loading } = useAuthUser();
  const fetchFn = useServerFn(getMyOrderByNumber);
  const q = useQuery({
    queryKey: ["my-order", decoded, user?.id],
    queryFn: () => fetchFn({ data: { number: decoded } }),
    enabled: !!user,
  });

  if (loading) return <div className="py-12 text-center text-sm text-muted-foreground">Carregando…</div>;
  if (!user) {
    return (
      <div className="mx-auto max-w-md space-y-3 py-16 text-center">
        <h1 className="text-xl font-bold">Conecte-se para ver este pedido</h1>
        <Link to="/minha-conta" className="text-sm underline">Ir para Minha conta</Link>
      </div>
    );
  }

  if (q.isLoading) return <div className="py-12 text-center text-sm text-muted-foreground">Carregando…</div>;
  const order = q.data;
  if (!order)
    return (
      <div className="mx-auto max-w-md space-y-3 py-16 text-center">
        <h1 className="text-xl font-bold">Pedido não encontrado</h1>
        <Link to="/meus-pedidos" className="text-sm hover:underline">← meus pedidos</Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-6">
      <div className="flex items-center justify-between">
        <Link to="/meus-pedidos" className="text-sm hover:underline">← meus pedidos</Link>
      </div>
      <OrderSummary order={order} />
      <OrderActions orderNumber={order.number} />
    </div>
  );
}
