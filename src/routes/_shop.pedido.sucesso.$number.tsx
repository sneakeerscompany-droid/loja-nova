import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPublicOrderByNumber } from "@/lib/orders.functions";
import { OrderSummary } from "@/components/shop/OrderSummary";
import { OrderActions } from "@/components/shop/OrderActions";

export const Route = createFileRoute("/_shop/pedido/sucesso/$number")({
  head: ({ params }) => ({
    meta: [
      { title: `Pedido ${params.number} confirmado` },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SuccessPage,
});

function SuccessPage() {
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
      <div className="space-y-2 rounded-xl border bg-card p-6 text-center">
        <div
          className="mx-auto grid h-12 w-12 place-items-center rounded-full text-white"
          style={{ background: "#16a34a" }}
        >
          ✓
        </div>
        <h1 className="text-2xl font-bold">Pedido confirmado</h1>
        <p className="text-sm text-muted-foreground">Pagamento aprovado. Em breve enviaremos atualizações.</p>
      </div>

      <OrderSummary order={order} />
      <OrderActions orderNumber={order.number} />
    </div>
  );
}
