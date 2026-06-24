// Lógica compartilhada de processamento de status MP.
// Server-only: NUNCA importar de componente/rota client.
// Carrega supabaseAdmin e o provider, busca o pagamento, atualiza estado
// do pedido, registra transação e baixa estoque quando aprovado.

import { MercadoPagoProvider } from "@/integrations/payment/MercadoPagoProvider";

const APPROVED_STATUSES = new Set(["approved"]);
const FAILED_STATUSES = new Set(["rejected", "cancelled", "charged_back"]);

export async function processMercadoPagoStatus(
  externalId: string,
  eventType: string,
): Promise<{ status: string; orderStatus: string | null }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  // credenciais
  const { data: integ } = await supabaseAdmin
    .from("integrations")
    .select("enabled, sandbox, config")
    .eq("provider", "mercadopago")
    .maybeSingle();
  if (!integ?.config) throw new Error("Mercado Pago não configurado");
  const cfg = integ.config as Record<string, string | undefined>;
  if (!cfg.access_token) throw new Error("access_token ausente");

  const provider = new MercadoPagoProvider({
    accessToken: String(cfg.access_token),
    publicKey: cfg.public_key,
    webhookSecret: cfg.webhook_secret,
    sandbox: !!integ.sandbox,
  });

  // busca pagamento na API
  const mp = await provider.getPaymentStatus(externalId);

  // busca pagamento local pelo external_id (Pix interno legado) ou pelo
  // external_reference = orderNumber (Checkout Pro). Em Checkout Pro a linha
  // payments foi criada com external_id = preference_id, mas o webhook traz
  // o payment_id do MP — então o fallback é localizar pelo pedido.
  let pay: { id: string; order_id: string; status: string; method: string | null } | null = null;
  {
    const { data } = await supabaseAdmin
      .from("payments")
      .select("id, order_id, status, method")
      .eq("external_id", externalId)
      .maybeSingle();
    pay = data ?? null;
  }
  if (!pay && mp.externalReference) {
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("id")
      .eq("number", mp.externalReference)
      .maybeSingle();
    if (order) {
      const { data } = await supabaseAdmin
        .from("payments")
        .select("id, order_id, status, method")
        .eq("order_id", order.id)
        .eq("provider", "mercadopago")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      pay = data ?? null;
      // grava o payment_id real do MP nessa linha para próximas atualizações
      if (pay) {
        await supabaseAdmin.from("payments").update({ external_id: externalId }).eq("id", pay.id);
      }
    }
  }
  if (!pay) {
    // Pagamento desconhecido (não criado por nós)
    return { status: mp.status, orderStatus: null };
  }

  // idempotência: se status idêntico, registra transação mas não reprocessa pedido
  const previousStatus = pay.status;

  // mapeia payment_type_id do MP para nosso enum
  function mapMethod(mpType?: string | null): "pix" | "card" | "boleto" | "manual" | null {
    if (!mpType) return null;
    const t = mpType.toLowerCase();
    if (t === "pix" || t === "bank_transfer") return "pix";
    if (t.includes("card")) return "card";
    if (t === "ticket" || t === "bolbradesco" || t === "boleto") return "boleto";
    return null;
  }
  const mappedMethod = mapMethod(mp.method) ?? pay.method as ("pix" | "card" | "boleto" | "manual" | null);

  await supabaseAdmin
    .from("payments")
    .update({
      status: mp.status,
      raw: mp.raw as never,
      ...(mappedMethod ? { method: mappedMethod } : {}),
      ...(mp.qrCode ? { qr_code: mp.qrCode } : {}),
      ...(mp.qrCodeBase64 ? { qr_code_base64: mp.qrCodeBase64 } : {}),
      ...(mp.checkoutUrl ? { checkout_url: mp.checkoutUrl } : {}),
    })
    .eq("id", pay.id);

  await supabaseAdmin.from("payment_transactions").insert({
    payment_id: pay.id,
    provider: "mercadopago",
    event_type: eventType,
    external_id: externalId,
    status: mp.status,
    raw: mp.raw as never,
  });

  // se mudou para aprovado → marca pedido como pago + baixa estoque (uma vez)
  let orderStatus: string | null = null;
  if (APPROVED_STATUSES.has(mp.status) && !APPROVED_STATUSES.has(previousStatus)) {
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("id, status")
      .eq("id", pay.order_id)
      .maybeSingle();

    if (order && order.status === "pending") {
      await supabaseAdmin
        .from("orders")
        .update({ status: "paid", payment_method: mappedMethod })
        .eq("id", order.id);
      orderStatus = "paid";


      // baixa estoque
      const { data: items } = await supabaseAdmin
        .from("order_items")
        .select("product_id, variation_option_id, variant_id, quantity")
        .eq("order_id", order.id);
      if (items?.length) {
        const movements = items.map((it) => ({
          product_id: it.variant_id || it.variation_option_id ? null : it.product_id,
          variation_option_id: it.variation_option_id,
          variant_id: it.variant_id,
          qty_delta: -Math.abs(it.quantity),
          reason: "sale" as const,
          note: `Pedido ${order.id}`,
        }));
        await supabaseAdmin.from("inventory_movements").insert(movements);
      }

    }
  } else if (FAILED_STATUSES.has(mp.status) && !FAILED_STATUSES.has(previousStatus)) {
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("id, status")
      .eq("id", pay.order_id)
      .maybeSingle();
    if (order && order.status === "pending") {
      await supabaseAdmin
        .from("orders")
        .update({ status: "payment_failed" })
        .eq("id", order.id);
      orderStatus = "payment_failed";
    }
  }

  return { status: mp.status, orderStatus };
}
