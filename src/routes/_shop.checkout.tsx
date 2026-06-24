import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useCart } from "@/hooks/useCart";
import { createGuestOrder } from "@/lib/checkout.functions";
import { quoteShipping, type QuoteOption } from "@/lib/shipping.functions";
import { formatBRL } from "@/utils/format";

export const Route = createFileRoute("/_shop/checkout")({
  head: () => ({
    meta: [
      { title: "Finalizar compra" },
      { name: "robots", content: "noindex" },
      { property: "og:url", content: "/checkout" },
    ],
    links: [{ rel: "canonical", href: "/checkout" }],
  }),
  component: CheckoutPage,
});

const UF = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];

type Step = 1 | 2 | 3 | 4;

interface ShippingSelection {
  provider: "pickup" | "melhorenvio";
  serviceId: number | null;
  serviceName: string;
  price: number;
}

function CheckoutPage() {
  const { items, totals, coupon, clear } = useCart();
  const navigate = useNavigate();
  const createOrder = useServerFn(createGuestOrder);
  const quoteFn = useServerFn(quoteShipping);

  const [step, setStep] = useState<Step>(1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [customer, setCustomer] = useState({ name: "", email: "", phone: "", document: "" });
  const [address, setAddress] = useState({
    cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "",
  });
  const [notes, setNotes] = useState("");

  // Frete
  const [quotes, setQuotes] = useState<QuoteOption[]>([]);
  const [pickupAvailable, setPickupAvailable] = useState(false);
  const [quoteMsg, setQuoteMsg] = useState<string | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [shipping, setShipping] = useState<ShippingSelection | null>(null);

  if (!items.length) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Carrinho vazio</h1>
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

  function validateStep1() {
    if (customer.name.trim().length < 2) return "Informe o nome completo.";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customer.email)) return "Email inválido.";
    if (customer.phone.replace(/\D/g, "").length < 10) return "Telefone inválido.";
    return null;
  }
  function validateStep2() {
    if (address.cep.replace(/\D/g, "").length !== 8) return "CEP inválido.";
    if (!address.street.trim()) return "Informe a rua.";
    if (!address.number.trim()) return "Informe o número.";
    if (!address.neighborhood.trim()) return "Informe o bairro.";
    if (!address.city.trim()) return "Informe a cidade.";
    if (address.state.length !== 2) return "UF é obrigatória.";
    return null;
  }

  async function loadQuotes() {
    setQuoting(true); setQuoteMsg(null);
    try {
      const res = await quoteFn({
        data: {
          toPostalCode: address.cep,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        },
      });
      setQuotes(res.options);
      setPickupAvailable(res.pickupAvailable);
      if (!res.options.length && !res.pickupAvailable) {
        setQuoteMsg(res.message ?? "Nenhuma opção de frete disponível.");
      } else if (res.message) {
        setQuoteMsg(res.message);
      }
    } catch (e) {
      setQuoteMsg(e instanceof Error ? e.message : "Erro ao cotar frete");
    } finally {
      setQuoting(false);
    }
  }

  async function next() {
    setErr(null);
    if (step === 1) {
      const v = validateStep1(); if (v) return setErr(v);
      setStep(2); return;
    }
    if (step === 2) {
      const v = validateStep2(); if (v) return setErr(v);
      setStep(3);
      await loadQuotes();
      return;
    }
    if (step === 3) {
      if (!shipping) return setErr("Selecione uma opção de frete.");
      setStep(4); return;
    }
  }

  async function submit() {
    setErr(null);
    setBusy(true);
    try {
      const result = await createOrder({
        data: {
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            variationOptionId: i.variationOptionId,
            quantity: i.quantity,
          })),

          customer: {
            name: customer.name.trim(),
            email: customer.email.trim().toLowerCase(),
            phone: customer.phone,
            document: customer.document.trim() || null,
          },
          address: {
            cep: address.cep,
            street: address.street.trim(),
            number: address.number.trim(),
            complement: address.complement.trim() || null,
            neighborhood: address.neighborhood.trim(),
            city: address.city.trim(),
            state: address.state.toUpperCase(),
          },
          shipping: shipping ?? null,
          couponCode: coupon?.code ?? null,
          notes: notes.trim() || null,
        },
      });
      clear();
      navigate({
        to: "/pedido/pendente/$number",
        params: { number: encodeURIComponent(result.orderNumber) },
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao finalizar pedido");
    } finally {
      setBusy(false);
    }
  }

  const StepDot = ({ n, label }: { n: number; label: string }) => (
    <div className="flex items-center gap-2">
      <span
        className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold ${
          step >= n ? "" : "bg-muted text-muted-foreground"
        }`}
        style={step >= n ? { background: "var(--sf-primary, #111)", color: "#fff" } : undefined}
      >
        {n}
      </span>
      <span className={`text-xs ${step === n ? "font-semibold" : "text-muted-foreground"}`}>{label}</span>
    </div>
  );

  const Input = (p: { label: string; value: string; onChange: (v: string) => void; maxLength?: number; type?: string; placeholder?: string }) => (
    <label className="block space-y-1 text-sm">
      <span className="text-xs font-medium">{p.label}</span>
      <input
        type={p.type ?? "text"}
        value={p.value}
        onChange={(e) => p.onChange(e.target.value)}
        maxLength={p.maxLength}
        placeholder={p.placeholder}
        className="h-9 w-full rounded-md border bg-background px-3 text-sm"
      />
    </label>
  );

  const shippingPrice = shipping?.price ?? 0;
  const grandTotal = totals.total + shippingPrice;

  return (
    <div className="grid gap-8 py-2 lg:grid-cols-[1fr_360px]">
      <section className="space-y-6">
        <h1 className="text-2xl font-bold">Checkout</h1>
        <div className="flex flex-wrap items-center gap-6 border-b pb-3">
          <StepDot n={1} label="Cliente" />
          <StepDot n={2} label="Endereço" />
          <StepDot n={3} label="Frete" />
          <StepDot n={4} label="Revisão" />
        </div>

        {err && <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{err}</div>}

        {step === 1 && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">{Input({ label: "Nome completo", value: customer.name, onChange: (v) => setCustomer({ ...customer, name: v }), maxLength: 120 })}</div>
            {Input({ label: "Email", type: "email", value: customer.email, onChange: (v) => setCustomer({ ...customer, email: v }), maxLength: 200 })}
            {Input({ label: "Telefone (com DDD)", value: customer.phone, onChange: (v) => setCustomer({ ...customer, phone: v }), maxLength: 20, placeholder: "(11) 99999-9999" })}
            <div className="sm:col-span-2">{Input({ label: "CPF / CNPJ (opcional)", value: customer.document, onChange: (v) => setCustomer({ ...customer, document: v }), maxLength: 20 })}</div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-3 sm:grid-cols-6">
            <div className="sm:col-span-2">{Input({ label: "CEP", value: address.cep, onChange: (v) => setAddress({ ...address, cep: v }), maxLength: 9, placeholder: "00000-000" })}</div>
            <div className="sm:col-span-4">{Input({ label: "Rua", value: address.street, onChange: (v) => setAddress({ ...address, street: v }), maxLength: 200 })}</div>
            <div className="sm:col-span-2">{Input({ label: "Número", value: address.number, onChange: (v) => setAddress({ ...address, number: v }), maxLength: 20 })}</div>
            <div className="sm:col-span-4">{Input({ label: "Complemento (opcional)", value: address.complement, onChange: (v) => setAddress({ ...address, complement: v }), maxLength: 80 })}</div>
            <div className="sm:col-span-3">{Input({ label: "Bairro", value: address.neighborhood, onChange: (v) => setAddress({ ...address, neighborhood: v }), maxLength: 120 })}</div>
            <div className="sm:col-span-2">{Input({ label: "Cidade", value: address.city, onChange: (v) => setAddress({ ...address, city: v }), maxLength: 120 })}</div>
            <label className="block space-y-1 text-sm sm:col-span-1">
              <span className="text-xs font-medium">UF</span>
              <select
                value={address.state}
                onChange={(e) => setAddress({ ...address, state: e.target.value })}
                className="h-9 w-full rounded-md border bg-background px-2 text-sm"
              >
                <option value="">—</option>
                {UF.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </label>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            {quoting && <p className="text-sm text-muted-foreground">Calculando frete...</p>}
            {quoteMsg && <p className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">{quoteMsg}</p>}
            {!quoting && quotes.length === 0 && !pickupAvailable && (
              <button type="button" onClick={loadQuotes} className="text-sm text-primary hover:underline">
                Tentar novamente
              </button>
            )}
            <ul className="space-y-2">
              {pickupAvailable && (
                <li>
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border p-3 hover:bg-muted/40">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="ship"
                        checked={shipping?.provider === "pickup"}
                        onChange={() =>
                          setShipping({ provider: "pickup", serviceId: null, serviceName: "Retirada local", price: 0 })
                        }
                      />
                      <div>
                        <div className="text-sm font-medium">Retirada local</div>
                        <div className="text-xs text-muted-foreground">Retire na loja</div>
                      </div>
                    </div>
                    <div className="text-sm font-bold">Grátis</div>
                  </label>
                </li>
              )}
              {quotes.map((q) => (
                <li key={q.serviceId}>
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border p-3 hover:bg-muted/40">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="ship"
                        checked={shipping?.serviceId === q.serviceId}
                        onChange={() =>
                          setShipping({
                            provider: "melhorenvio",
                            serviceId: q.serviceId,
                            serviceName: `${q.company} - ${q.name}`,
                            price: q.price,
                          })
                        }
                      />
                      <div>
                        <div className="text-sm font-medium">{q.company} · {q.name}</div>
                        <div className="text-xs text-muted-foreground">
                          Entrega em até {q.deliveryTime} dia(s)
                        </div>
                      </div>
                    </div>
                    <div className="text-sm font-bold">{formatBRL(q.price)}</div>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4 text-sm">
            <section className="rounded-md border bg-card p-3">
              <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">Cliente</h3>
              <p>{customer.name}</p>
              <p className="text-xs text-muted-foreground">{customer.email} · {customer.phone}</p>
            </section>
            <section className="rounded-md border bg-card p-3">
              <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">Endereço</h3>
              <p>{address.street}, {address.number}{address.complement ? ` — ${address.complement}` : ""}</p>
              <p className="text-xs text-muted-foreground">{address.neighborhood} · {address.city}/{address.state} · CEP {address.cep}</p>
            </section>
            {shipping && (
              <section className="rounded-md border bg-card p-3">
                <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">Frete</h3>
                <p>{shipping.serviceName}</p>
                <p className="text-xs text-muted-foreground">{shipping.price === 0 ? "Grátis" : formatBRL(shipping.price)}</p>
              </section>
            )}
            <label className="block space-y-1">
              <span className="text-xs font-medium">Observações (opcional)</span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                maxLength={500}
                className="w-full rounded-md border bg-background p-2 text-sm"
              />
            </label>
          </div>
        )}

        <div className="flex justify-between gap-3 pt-2">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => { setErr(null); setStep((s) => (s - 1) as Step); }}
              className="h-10 rounded-md border px-4 text-sm hover:bg-muted"
              disabled={busy}
            >
              Voltar
            </button>
          ) : (
            <Link to="/carrinho" className="self-center text-sm text-muted-foreground hover:underline">
              ← voltar ao carrinho
            </Link>
          )}
          {step < 4 ? (
            <button
              type="button"
              onClick={next}
              className="h-10 rounded-md px-6 text-sm font-semibold"
              style={{ background: "var(--sf-primary, #111)", color: "#fff" }}
            >
              Continuar
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={busy}
              className="h-10 rounded-md px-6 text-sm font-semibold disabled:opacity-50"
              style={{ background: "var(--sf-primary, #111)", color: "#fff" }}
            >
              {busy ? "Criando pedido…" : "Finalizar pedido"}
            </button>
          )}
        </div>
      </section>

      <aside className="space-y-2 rounded-xl border bg-card p-4 text-sm self-start">
        <h2 className="text-base font-semibold">Resumo</h2>
        <ul className="divide-y text-xs">
          {items.map((i) => (
            <li key={i.key} className="flex justify-between gap-2 py-1.5">
              <span className="line-clamp-2">{i.name} × {i.quantity}</span>
              <span>{formatBRL(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between border-t pt-2">
          <span>Subtotal</span>
          <span>{formatBRL(totals.subtotal)}</span>
        </div>
        {totals.discount > 0 && (
          <div className="flex justify-between text-green-600">
            <span>Desconto {coupon ? `(${coupon.code})` : ""}</span>
            <span>-{formatBRL(totals.discount)}</span>
          </div>
        )}
        {shipping && (
          <div className="flex justify-between">
            <span>Frete</span>
            <span>{shipping.price === 0 ? "Grátis" : formatBRL(shipping.price)}</span>
          </div>
        )}
        <div className="mt-1 flex justify-between border-t pt-2 text-base font-bold">
          <span>Total</span>
          <span>{formatBRL(grandTotal)}</span>
        </div>
      </aside>
    </div>
  );
}
