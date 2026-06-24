import { createFileRoute } from "@tanstack/react-router";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Signature",
} as const;

export const Route = createFileRoute("/api/public/webhooks/melhorenvio")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async () => new Response("ok", { status: 200, headers: CORS }),
      POST: async ({ request }) => {
        const rawBody = await request.text();
        let payload: Record<string, unknown> = {};
        try { payload = rawBody ? JSON.parse(rawBody) : {}; } catch { /* ignore */ }

        const eventType = (payload.event as string | undefined) ?? "unknown";
        const headerSecret =
          request.headers.get("x-signature") ??
          request.headers.get("x-webhook-secret") ??
          null;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const { data: logRow } = await supabaseAdmin
          .from("webhook_logs")
          .insert({
            provider: "melhorenvio",
            event_type: eventType,
            status: "received",
            payload: payload as never,
          })
          .select("id")
          .single();

        try {
          const { data: integ } = await supabaseAdmin
            .from("integrations")
            .select("config")
            .eq("provider", "melhorenvio")
            .maybeSingle();
          const cfg = (integ?.config ?? {}) as { webhook_secret?: string };

          if (cfg.webhook_secret && headerSecret !== cfg.webhook_secret) {
            await supabaseAdmin.from("webhook_logs").update({
              status: "invalid_signature", error: "segredo inválido",
            }).eq("id", logRow!.id);
            return new Response("invalid signature", { status: 401, headers: CORS });
          }

          // payload típico: { event, data: { id, status, tracking, ... } }
          const d = (payload.data ?? {}) as { id?: string; status?: string; tracking?: string };
          const externalId = d.id ?? (payload.id as string | undefined);
          if (!externalId) {
            await supabaseAdmin.from("webhook_logs").update({ status: "ignored", error: "sem id" }).eq("id", logRow!.id);
            return new Response("ok", { status: 200, headers: CORS });
          }

          const { data: shipment } = await supabaseAdmin
            .from("shipments")
            .select("id, order_id, status")
            .eq("external_id", externalId)
            .maybeSingle();
          if (!shipment) {
            await supabaseAdmin.from("webhook_logs").update({ status: "ignored", error: "shipment desconhecido" }).eq("id", logRow!.id);
            return new Response("ok", { status: 200, headers: CORS });
          }

          await supabaseAdmin.from("shipments").update({
            status: d.status ?? shipment.status,
            tracking_code: d.tracking ?? undefined,
            raw: { webhook: payload } as never,
          }).eq("id", shipment.id);

          const s = (d.status ?? "").toLowerCase();
          if (["delivered", "entregue"].includes(s)) {
            await supabaseAdmin.from("orders").update({ status: "delivered" }).eq("id", shipment.order_id);
          } else if (["posted", "in_transit", "enviado"].includes(s)) {
            const { data: o } = await supabaseAdmin.from("orders").select("status").eq("id", shipment.order_id).maybeSingle();
            if (o?.status === "paid" || o?.status === "processing") {
              await supabaseAdmin.from("orders").update({ status: "shipped" }).eq("id", shipment.order_id);
            }
          }

          await supabaseAdmin.from("webhook_logs").update({ status: `processed:${d.status ?? "ok"}` }).eq("id", logRow!.id);
          return new Response("ok", { status: 200, headers: CORS });
        } catch (err) {
          const message = err instanceof Error ? err.message : "Erro";
          if (logRow?.id) {
            await supabaseAdmin.from("webhook_logs").update({ status: "error", error: message }).eq("id", logRow.id);
          }
          await supabaseAdmin.from("system_errors").insert({
            source: "webhook:melhorenvio", message, context: {} as never,
          });
          return new Response("logged", { status: 200, headers: CORS });
        }
      },
    },
  },
});
