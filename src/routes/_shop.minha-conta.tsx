import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useAuthUser } from "@/hooks/useAuth";

export const Route = createFileRoute("/_shop/minha-conta")({
  head: () => ({
    meta: [
      { title: "Minha conta" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyAccountPage,
});

function MyAccountPage() {
  const { user, loading, signOut } = useAuthUser();
  const navigate = useNavigate();
  const [orderNumber, setOrderNumber] = useState("");

  const trackOrder = (e: FormEvent) => {
    e.preventDefault();
    const n = orderNumber.trim();
    if (!n) return;
    navigate({ to: "/pedido/sucesso/$number", params: { number: n } });
  };

  if (loading) return <div className="py-12 text-center text-sm text-muted-foreground">Carregando…</div>;

  return (
    <div className="mx-auto max-w-xl space-y-6 py-6">
      <h1 className="text-2xl font-bold">Minha conta</h1>

      {user ? (
        <>
          <section className="space-y-2 rounded-xl border bg-card p-4 text-sm">
            <p className="text-xs uppercase text-muted-foreground">Conectado como</p>
            <p className="font-medium">{user.email}</p>
            <div className="flex gap-2 pt-2">
              <Link
                to="/meus-pedidos"
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
              >
                Meus pedidos
              </Link>
              <button
                type="button"
                onClick={signOut}
                className="rounded-md border px-4 py-2 text-sm hover:bg-muted"
              >
                Sair
              </button>
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="space-y-3 rounded-xl border bg-card p-4 text-sm">
            <h2 className="text-base font-semibold">Acessar sua conta</h2>
            <p className="text-muted-foreground">
              Entre ou crie uma conta para ver seus pedidos, endereços e acompanhar entregas.
            </p>
            <Link
              to="/auth"
              className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            >
              Entrar ou criar conta
            </Link>
          </section>

          <section className="space-y-3 rounded-xl border bg-card p-4 text-sm">
            <h2 className="text-base font-semibold">Acompanhe seu pedido</h2>
            <p className="text-muted-foreground">
              Já tem um número de pedido? Informe abaixo para acompanhar sem fazer login.
            </p>
            <form onSubmit={trackOrder} className="flex gap-2">
              <input
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="Ex: #20260101-0001"
                className="h-10 flex-1 rounded-md border bg-background px-3 text-sm"
              />
              <button
                type="submit"
                className="rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
              >
                Acompanhar
              </button>
            </form>
          </section>
        </>

      )}
    </div>
  );
}
