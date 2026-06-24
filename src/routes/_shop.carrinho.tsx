import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useCart } from "@/hooks/useCart";
import { formatBRL } from "@/utils/format";

export const Route = createFileRoute("/_shop/carrinho")({
  head: () => ({
    meta: [
      { title: "Carrinho" },
      { name: "robots", content: "noindex" },
      { property: "og:url", content: "/carrinho" },
    ],
    links: [{ rel: "canonical", href: "/carrinho" }],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, totals, coupon, removeItem, setQuantity, applyCoupon, setCoupon } = useCart();
  const [couponInput, setCouponInput] = useState("");
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onApply() {
    setBusy(true);
    const r = await applyCoupon(couponInput);
    setCouponMsg({ ok: r.ok, text: r.message });
    setBusy(false);
  }

  if (!items.length) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Seu carrinho está vazio</h1>
        <p className="text-sm text-muted-foreground">Explore a loja e adicione produtos.</p>
        <Link
          to="/"
          className="inline-block rounded-md px-5 py-2.5 text-sm font-semibold"
          style={{ background: "var(--sf-primary, #111)", color: "#fff" }}
        >
          Voltar à loja
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 py-2 lg:grid-cols-[1fr_360px]">
      <section className="space-y-3">
        <h1 className="text-2xl font-bold">Carrinho ({totals.itemCount})</h1>
        <ul className="divide-y rounded-xl border bg-card">
          {items.map((i) => (
            <li key={i.key} className="flex gap-3 p-3">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                {i.imageUrl ? (
                  <img src={i.imageUrl} alt={i.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-[10px] text-muted-foreground">sem imagem</div>
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Link
                  to="/produto/$slug"
                  params={{ slug: i.slug }}
                  className="line-clamp-2 text-sm font-medium hover:underline"
                >
                  {i.name}
                </Link>
                {i.variationLabel && (
                  <p className="text-xs text-muted-foreground">Variação: {i.variationLabel}</p>
                )}
                {i.sku && <p className="text-[11px] text-muted-foreground">SKU: {i.sku}</p>}
                <div className="mt-1 flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center rounded-md border">
                    <button
                      type="button"
                      onClick={() => setQuantity(i.key, i.quantity - 1)}
                      className="h-8 w-8 text-sm hover:bg-muted disabled:opacity-40"
                      disabled={i.quantity <= 1}
                      aria-label="Diminuir"
                    >
                      −
                    </button>
                    <span className="min-w-8 px-2 text-center text-sm">{i.quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity(i.key, i.quantity + 1)}
                      className="h-8 w-8 text-sm hover:bg-muted disabled:opacity-40"
                      disabled={i.quantity >= i.maxStock}
                      aria-label="Aumentar"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(i.key)}
                    className="text-xs text-muted-foreground hover:text-foreground hover:underline"
                  >
                    Remover
                  </button>
                </div>
              </div>
              <div className="text-right text-sm font-semibold">{formatBRL(i.unitPrice * i.quantity)}</div>
            </li>
          ))}
        </ul>
      </section>

      <aside className="space-y-4">
        <div className="space-y-3 rounded-xl border bg-card p-4">
          <h2 className="text-base font-semibold">Cupom de desconto</h2>
          <div className="flex gap-2">
            <input
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              maxLength={40}
              placeholder="CODIGO"
              className="h-9 flex-1 rounded-md border bg-background px-3 text-sm"
            />
            <button
              type="button"
              onClick={onApply}
              disabled={busy}
              className="h-9 rounded-md border px-3 text-sm font-medium hover:bg-muted disabled:opacity-50"
            >
              Aplicar
            </button>
          </div>
          {couponMsg && (
            <p className={`text-xs ${couponMsg.ok ? "text-green-600" : "text-destructive"}`}>{couponMsg.text}</p>
          )}
          {coupon && (
            <div className="flex items-center justify-between text-xs">
              <span>
                Cupom <strong>{coupon.code}</strong> aplicado
              </span>
              <button
                type="button"
                onClick={() => {
                  setCoupon(null);
                  setCouponMsg(null);
                  setCouponInput("");
                }}
                className="text-muted-foreground hover:underline"
              >
                remover
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2 rounded-xl border bg-card p-4 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatBRL(totals.subtotal)}</span>
          </div>
          {totals.discount > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Desconto</span>
              <span>-{formatBRL(totals.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Frete</span>
            <span>calculado no checkout</span>
          </div>
          <div className="mt-2 flex justify-between border-t pt-2 text-base font-bold">
            <span>Total</span>
            <span>{formatBRL(totals.total)}</span>
          </div>
          <Link
            to="/checkout"
            className="mt-2 block rounded-md py-2.5 text-center text-sm font-semibold"
            style={{ background: "var(--sf-primary, #111)", color: "#fff" }}
          >
            Ir para o pagamento
          </Link>
          <Link to="/" className="block text-center text-xs text-muted-foreground hover:underline">
            continuar comprando
          </Link>
        </div>
      </aside>
    </div>
  );
}
