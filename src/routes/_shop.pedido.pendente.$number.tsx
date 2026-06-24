import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect } from "react";
import { getPublicOrderByNumber } from "@/lib/orders.functions";
import { createMercadoPagoPreference } from "@/lib/payment.functions";
import { OrderSummary } from "@/components/shop/OrderSummary";
import { OrderActions } from "@/components/shop/OrderActions";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/_shop/pedido/pendente/$number")({
  head: ({ params }) => ({
    meta: [
      { title: `Pedido ${params.number}` },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PendingOrderPage,
});

function PendingOrderPage() {
  const { number } = Route.useParams();
  const decoded = decodeURIComponent(number);
  const navigate = useNavigate();
  const fetchFn = useServerFn(getPublicOrderByNumber);

  const orderQ = useQuery({
    queryKey: ["public-order", decoded],
    queryFn: () => fetchFn({ data: { number: decoded } }),
    refetchInterval: (q) => {
      const s = q.state.data?.status;
      if (!s) return 8000;
      if (s === "paid" || s === "processing" || s === "shipped" || s === "delivered") return false;
      if (s === "payment_failed" || s === "canceled") return false;
      return 8000;
    },
  });

  // Redireciona automaticamente ao mudar de status
  useEffect(() => {
    const s = orderQ.data?.status;
    const n = orderQ.data?.number;
    if (!s || !n) return;
    if (s === "paid" || s === "processing" || s === "shipped" || s === "delivered") {
      navigate({ to: "/pedido/sucesso/$number", params: { number: n }, replace: true });
    } else if (s === "payment_failed") {
      navigate({ to: "/pedido/erro/$number", params: { number: n }, replace: true });
    }
  }, [orderQ.data?.status, orderQ.data?.number, navigate]);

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
        <h1 className="text-2xl font-bold">Pedido criado</h1>
        <p className="text-sm text-muted-foreground">Número do pedido</p>
        <p className="text-2xl font-mono font-bold">{order.number}</p>
        <p className="mx-auto max-w-md rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
          Pedido criado com status <strong>pendente</strong>. Escolha como pagar abaixo.
        </p>
      </div>

      <PaymentSection orderNumber={order.number} />

      <OrderSummary order={order} />
      <OrderActions orderNumber={order.number} />
    </div>
  );
}

function PaymentSection({ orderNumber }: { orderNumber: string }) {
  const createFn = useServerFn(createMercadoPagoPreference);

  const mutation = useMutation({
    mutationFn: async () => {
      console.log("[MP Checkout] mutationFn:start", { orderNumber });
      try {
        const result = await createFn({ data: { orderNumber } });
        console.log("[MP Checkout] mutationFn:success", result);
        return result;
      } catch (error) {
        console.error("[MP Checkout] mutationFn:error", {
          error,
          message: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined,
        });
        throw error;
      }
    },
    onSuccess: (r) => {
      console.log("[MP Checkout] onSuccess", { result: r, initPoint: r?.initPoint });
      // Redireciona ao checkout hospedado do Mercado Pago
      console.log("[MP Checkout] redirect:start", { initPoint: r.initPoint });
      window.location.href = r.initPoint;
      console.log("[MP Checkout] redirect:assigned", { href: window.location.href });
    },
    onError: (err) => {
      console.error("[MP Checkout] onError", {
        err,
        message: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
      });
      toast({
        title: "Erro ao iniciar pagamento",
        description: err instanceof Error ? err.message : String(err),
        variant: "destructive",
      });
    },
  });

  return (
    <section className="space-y-4 rounded-xl border bg-card p-4">
      <h2 className="text-sm font-bold uppercase tracking-wide">Pagamento</h2>
      <p className="text-xs text-muted-foreground">
        Você será redirecionado para o checkout oficial do Mercado Pago, onde poderá
        pagar com Pix, cartão de crédito ou boleto.
      </p>
      <Button
        type="button"
        className="w-full"
        size="lg"
        disabled={mutation.isPending}
        onClick={() => {
          console.log("[MP Checkout] button:onClick", { orderNumber, isPending: mutation.isPending });
          mutation.mutate();
        }}
      >
        {mutation.isPending ? "Abrindo Mercado Pago..." : "Pagar com Mercado Pago"}
      </Button>
    </section>
  );
}
