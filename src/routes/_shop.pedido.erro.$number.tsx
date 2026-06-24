import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPublicOrderByNumber } from "@/lib/orders.functions";
import { OrderSummary } from "@/components/shop/OrderSummary";
import { OrderActions } from "@/components/shop/OrderActions";

export const Route = createFileRoute("/_shop/pedido/erro/$number")({
  head: ({ params }) => ({
    meta: [
      { title: `Pedido ${params.number} — falha no pagamento` },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ErrorPage,
});

function ErrorPage() {
  const { number } = Route.useParams();
  const decoded = decodeURIComponent(number);
  const fetchFn = useServerFn(getPublicOrderByNumber);
  const orderQ = useQuery({
    queryKey: ["public-order", decoded],
    queryFn: () => fetchFn({ data: { number: decoded } }),
  });

  if (orderQ.isLoading) return <div className="py-12 text-center text-sm text-muted-foreground">Carregando…</div>;
  const order = orderQ.data;
  if (!order)
    return (
      <div className="mx-auto max-w-md space-y-3 py-16 text-center">
        <h1 className="text-xl font-bold">Pedido não encontrado</h1>
        <Link to="/" className="text-sm hover:underline">← voltar à loja</Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-6">
      <div className="space-y-2 rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-red-600 text-white">!</div>
        <h1 className="text-2xl font-bold">Pagamento não concluído</h1>
        <p className="text-sm">
          Não foi possível confirmar o pagamento deste pedido. Você pode tentar novamente ou
          entrar em contato com a loja.
        </p>
        <Link
          to="/pedido/pendente/$number"
          params={{ number: order.number }}
          className="mt-2 inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Tentar pagar novamente
        </Link>
      </div>

      <OrderSummary order={order} />
      <OrderActions orderNumber={order.number} />
    </div>
  );
}
