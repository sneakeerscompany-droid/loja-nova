import { createFileRoute } from "@tanstack/react-router";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Signature, X-Request-Id",
} as const;

export const Route = createFileRoute("/api/public/webhooks/mercadopago")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async () => new Response("ok", { status: 200, headers: CORS }),
      POST: async ({ request }) => {
        const url = new URL(request.url);
        const rawBody = await request.text();
        let payload: Record<string, unknown> = {};
        try { payload = rawBody ? JSON.parse(rawBody) : {}; } catch { /* ignore */ }

        const xSignature = request.headers.get("x-signature");
        const xRequestId = request.headers.get("x-request-id");

        // dataId pode vir no body.data.id ou querystring `?data.id=...&id=...`
        const data = (payload.data ?? {}) as { id?: string | number };
        const dataId =
          (data.id != null ? String(data.id) : null) ??
          url.searchParams.get("data.id") ??
          url.searchParams.get("id");

        const eventType =
          (typeof payload.action === "string" ? payload.action : null) ??
          (typeof payload.type === "string" ? payload.type : null) ??
          (typeof payload.topic === "string" ? payload.topic : null) ??
          "unknown";

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // registra log bruto antes de qualquer coisa
        const { data: logRow } = await supabaseAdmin
          .from("webhook_logs")
          .insert({
            provider: "mercadopago",
            event_type: eventType,
            status: "received",
            payload: { body: payload, query: Object.fromEntries(url.searchParams), headers: { "x-request-id": xRequestId } } as never,
          })
          .select("id")
          .single();

        try {
          // valida assinatura quando há segredo configurado
          const { data: integ } = await supabaseAdmin
            .from("integrations")
            .select("config, enabled")
            .eq("provider", "mercadopago")
            .maybeSingle();
          const cfg = (integ?.config ?? {}) as Record<string, string | undefined>;
          const secret = cfg.webhook_secret;

          if (!dataId) {
            await supabaseAdmin.from("webhook_logs").update({ status: "ignored", error: "sem data.id" }).eq("id", logRow!.id);
            return new Response("ok", { status: 200, headers: CORS });
          }

          // merchant_order notifications são duplicatas dos eventos payment — ignoramos.
          const isMerchantOrder =
            eventType === "merchant_order" ||
            payload.topic === "merchant_order" ||
            payload.type === "merchant_order";
          if (isMerchantOrder) {
            await supabaseAdmin.from("webhook_logs").update({ status: "ignored", error: "merchant_order (duplicado de payment)" }).eq("id", logRow!.id);
            return new Response("ok", { status: 200, headers: CORS });
          }

          // só processa eventos de payment
          const isPayment =
            eventType.includes("payment") ||
            payload.type === "payment" ||
            payload.topic === "payment";
          if (!isPayment) {
            await supabaseAdmin.from("webhook_logs").update({ status: "ignored", error: `tipo: ${eventType}` }).eq("id", logRow!.id);
            return new Response("ok", { status: 200, headers: CORS });
          }

          // Valida x-signature SOMENTE quando o header está presente (novo formato MP).
          // IPN legado (topic=payment) não envia x-signature; nesses casos a segurança
          // vem do fato de buscarmos o pagamento real via API com nosso access_token.
          if (secret && xSignature) {
            const { verifyMpSignature } = await import("@/integrations/payment/MercadoPagoProvider");
            const ok = await verifyMpSignature({ xSignature, xRequestId, dataId, secret });
            if (!ok) {
              await supabaseAdmin.from("webhook_logs").update({ status: "invalid_signature", error: "x-signature inválida" }).eq("id", logRow!.id);
              return new Response("invalid signature", { status: 401, headers: CORS });
            }
          }


          const { processMercadoPagoStatus } = await import("@/lib/payment.shared.server");
          const result = await processMercadoPagoStatus(dataId, eventType);

          await supabaseAdmin
            .from("webhook_logs")
            .update({ status: `processed:${result.status}` })
            .eq("id", logRow!.id);

          return new Response("ok", { status: 200, headers: CORS });
        } catch (err) {
          const message = err instanceof Error ? err.message : "Erro no webhook";
          if (logRow?.id) {
            await supabaseAdmin
              .from("webhook_logs")
              .update({ status: "error", error: message })
              .eq("id", logRow.id);
          }
          await supabaseAdmin.from("system_errors").insert({
            source: "webhook:mercadopago",
            message,
            context: { dataId, eventType } as never,
          });
          // Retornar 200 evita retries infinitos do MP para erros já registrados
          return new Response("logged", { status: 200, headers: CORS });
        }
      },
    },
  },
});
