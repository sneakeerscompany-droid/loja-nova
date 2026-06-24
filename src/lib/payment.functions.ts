import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface CreatePreferenceInput {
  orderNumber: string;
}

export interface CreatePreferenceResult {
  paymentId: string;
  preferenceId: string;
  initPoint: string;
  sandbox: boolean;
}

async function resolveBaseUrl(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabaseAdmin: any,
): Promise<string> {
  // 1) store_settings.store_url (se a coluna existir e estiver preenchida)
  try {
    const { data } = await supabaseAdmin
      .from("store_settings")
      .select("store_url")
      .limit(1)
      .maybeSingle();
    const storeUrl = (data as { store_url?: string } | null)?.store_url?.trim();
    if (storeUrl) return storeUrl.replace(/\/$/, "");
  } catch {
    // coluna pode não existir ainda — ignora e tenta próximo fallback
  }
  // 2) PUBLIC_BASE_URL
  const envUrl = process.env.PUBLIC_BASE_URL?.trim();
  if (envUrl) return envUrl.replace(/\/$/, "");
  // 3) request.origin
  try {
    const req = getRequest();
    const origin = new URL(req.url).origin;
    if (origin) return origin.replace(/\/$/, "");
  } catch {
    // sem request context
  }
  throw new Error(
    "Base URL não resolvida. Configure store_settings.store_url ou a env PUBLIC_BASE_URL.",
  );
}

/**
 * Cria uma preference de Checkout Pro para um pedido pendente e retorna a
 * URL de redirecionamento (init_point). Pública — orderNumber é a chave.
 * Reutiliza preference existente do mesmo pedido (idempotente).
 */
export const createMercadoPagoPreference = createServerFn({ method: "POST" })
  .inputValidator((data: CreatePreferenceInput) => {
    if (!data?.orderNumber || typeof data.orderNumber !== "string") {
      throw new Error("Pedido inválido");
    }
    return data;
  })
  .handler(async ({ data }): Promise<CreatePreferenceResult> => {
    console.log("[MP Preference] start", { orderNumber: data.orderNumber });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { MercadoPagoProvider } = await import("@/integrations/payment/MercadoPagoProvider");

    // 1. pedido
    console.log("[MP Preference] loading order", { orderNumber: data.orderNumber });
    const { data: order, error: oErr } = await supabaseAdmin
      .from("orders")
      .select("id, number, status, total, customer_name, customer_email")
      .eq("number", data.orderNumber)
      .maybeSingle();
    if (oErr) throw new Error(oErr.message);
    if (!order) throw new Error("Pedido não encontrado");
    if (order.status !== "pending") {
      throw new Error(`Pedido não pode receber pagamento (status: ${order.status})`);
    }
    if (!order.customer_email) throw new Error("Pedido sem email do cliente");
    console.log("[MP Preference] order loaded", {
      orderId: order.id,
      orderNumber: order.number,
      status: order.status,
      total: order.total,
      hasEmail: !!order.customer_email,
    });

    // 2. credenciais
    console.log("[MP Preference] loading integration");
    const { data: integ, error: iErr } = await supabaseAdmin
      .from("integrations")
      .select("enabled, sandbox, config")
      .eq("provider", "mercadopago")
      .maybeSingle();
    if (iErr) throw new Error(iErr.message);
    if (!integ || !integ.enabled) throw new Error("Mercado Pago não está ativo");
    const cfg = (integ.config ?? {}) as Record<string, string | undefined>;
    if (!cfg.access_token) throw new Error("Mercado Pago: access_token não configurado");
    console.log("[MP Preference] integration loaded", {
      enabled: integ.enabled,
      sandbox: !!integ.sandbox,
      tokenPrefix: cfg.access_token.slice(0, 5),
      hasWebhookSecret: !!cfg.webhook_secret,
    });

    // 3. preference reutilizável (mesmo pedido, ainda pendente)
    console.log("[MP Preference] checking existing payment", { orderId: order.id });
    const { data: existing } = await supabaseAdmin
      .from("payments")
      .select("*")
      .eq("order_id", order.id)
      .eq("provider", "mercadopago")
      .in("status", ["pending", "in_process"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // Já existe preference completa → reusa
    if (existing?.checkout_url && existing?.external_id) {
      console.log("[MP Preference] returning existing payment", {
        paymentId: existing.id,
        preferenceId: existing.external_id,
        initPoint: existing.checkout_url,
        sandbox: !!integ.sandbox,
      });
      return {
        paymentId: existing.id,
        preferenceId: existing.external_id,
        initPoint: existing.checkout_url,
        sandbox: !!integ.sandbox,
      };
    }

    // 4. itens do pedido (para a preference)
    console.log("[MP Preference] loading order items", { orderId: order.id });
    const { data: items } = await supabaseAdmin
      .from("order_items")
      .select("product_id, name_snapshot, unit_price, quantity")
      .eq("order_id", order.id);
    console.log("[MP Preference] order items loaded", { count: items?.length ?? 0 });

    // 5. reutiliza linha pendente incompleta OU cria nova
    let payRow: { id: string };
    if (existing?.id) {
      console.log("[MP Preference] reusing incomplete payment row", { paymentId: existing.id });
      payRow = { id: existing.id };
    } else {
      console.log("[MP Preference] creating payment row", { orderId: order.id, amount: order.total });
      const { data: created, error: pErr } = await supabaseAdmin
        .from("payments")
        .insert({
          order_id: order.id,
          provider: "mercadopago",
          method: null,
          status: "pending",
          amount: order.total,
        })
        .select("id")
        .single();
      if (pErr || !created) throw new Error(pErr?.message ?? "Falha ao criar pagamento");
      payRow = created;
      console.log("[MP Preference] payment row created", { paymentId: payRow.id });
    }

    // 6. chama Mercado Pago — Checkout Pro
    const provider = new MercadoPagoProvider({
      accessToken: String(cfg.access_token),
      publicKey: cfg.public_key,
      webhookSecret: cfg.webhook_secret,
      sandbox: !!integ.sandbox,
    });

    const baseUrl = await resolveBaseUrl(supabaseAdmin);
    console.log("[MP Preference] base url resolved", { baseUrl });
    const [first_name, ...rest] = (order.customer_name ?? "Cliente").split(" ");
    const last_name = rest.join(" ") || first_name;
    const orderNum = order.number ?? order.id;

    try {
      console.log("[MP Preference] calling Mercado Pago createPreference", {
        orderId: order.id,
        orderNumber: orderNum,
        amount: Number(order.total),
        notificationUrl: `${baseUrl}/api/public/webhooks/mercadopago`,
        sandbox: !!integ.sandbox,
      });
      const result = await provider.createPreference({
        orderId: order.id,
        orderNumber: orderNum,
        amount: Number(order.total),
        description: `Pedido ${orderNum}`,
        items: (items ?? []).map((it) => ({
          id: it.product_id ?? order.id,
          title: it.name_snapshot,
          quantity: it.quantity,
          unit_price: Number(it.unit_price),
        })),
        payer: { email: order.customer_email, first_name, last_name },
        notificationUrl: `${baseUrl}/api/public/webhooks/mercadopago`,
        backUrls: {
          success: `${baseUrl}/pedido/sucesso/${encodeURIComponent(orderNum)}`,
          pending: `${baseUrl}/pedido/pendente/${encodeURIComponent(orderNum)}`,
          failure: `${baseUrl}/pedido/erro/${encodeURIComponent(orderNum)}`,
        },
        externalReference: orderNum,
      });

      const initPoint = integ.sandbox ? result.sandboxInitPoint : result.initPoint;
      console.log("[MP Preference] Mercado Pago preference created", {
        preferenceId: result.id,
        initPoint,
        rawInitPoint: result.initPoint,
        rawSandboxInitPoint: result.sandboxInitPoint,
        sandbox: !!integ.sandbox,
      });

      console.log("[MP Preference] updating payment row", { paymentId: payRow.id, preferenceId: result.id, initPoint });
      await supabaseAdmin
        .from("payments")
        .update({
          external_id: result.id,
          checkout_url: initPoint,
          raw: result.raw as never,
        })
        .eq("id", payRow.id);
      console.log("[MP Preference] payment row updated", { paymentId: payRow.id });

      console.log("[MP Preference] returning result", {
        paymentId: payRow.id,
        preferenceId: result.id,
        initPoint,
        sandbox: !!integ.sandbox,
      });
      return {
        paymentId: payRow.id,
        preferenceId: result.id,
        initPoint,
        sandbox: !!integ.sandbox,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro Mercado Pago";
      console.error("[MP Preference] error", {
        message,
        stack: err instanceof Error ? err.stack : undefined,
        raw: (err as { raw?: unknown })?.raw,
        orderId: order.id,
        paymentId: payRow.id,
      });
      await supabaseAdmin.from("payments").update({
        status: "error",
        raw: { error: message } as never,
      }).eq("id", payRow.id);
      await supabaseAdmin.from("system_errors").insert({
        source: "createMercadoPagoPreference",
        message,
        context: { order_id: order.id } as never,
      });
      throw new Error(message);
    }
  });

/**
 * Verifica status de pagamento na API do Mercado Pago e sincroniza.
 * Admin-only.
 */
export const verifyMercadoPagoPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { paymentId: string }) => {
    if (!data?.paymentId) throw new Error("paymentId obrigatório");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { data: roleOk } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!roleOk) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { processMercadoPagoStatus } = await import("./payment.shared.server");

    const { data: pay } = await supabaseAdmin
      .from("payments")
      .select("id, external_id, order_id")
      .eq("id", data.paymentId)
      .maybeSingle();
    if (!pay?.external_id) throw new Error("Pagamento sem external_id");

    const result = await processMercadoPagoStatus(pay.external_id, "manual_verify");
    return { ok: true, status: result.status };
  });
