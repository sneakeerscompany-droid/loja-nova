import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface QuoteInput {
  toPostalCode: string;
  items: Array<{ productId: string; quantity: number }>;
}

export interface QuoteOption {
  serviceId: number;
  name: string;
  company: string;
  price: number;
  deliveryTime: number;
}

export interface QuoteResult {
  ok: boolean;
  options: QuoteOption[];
  message?: string;
  pickupAvailable: boolean;
}

/**
 * Cotação pública de frete. Usada pelo checkout antes de criar o pedido.
 * Retorna lista vazia + pickupAvailable=true quando ME não está configurado
 * mas retirada local está habilitada.
 */
export const quoteShipping = createServerFn({ method: "POST" })
  .inputValidator((data: QuoteInput) => {
    if (!data?.toPostalCode || data.toPostalCode.replace(/\D/g, "").length !== 8) {
      throw new Error("CEP inválido");
    }
    if (!Array.isArray(data.items) || data.items.length === 0) {
      throw new Error("Carrinho vazio");
    }
    return data;
  })
  .handler(async ({ data }): Promise<QuoteResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getMelhorEnvioProvider, logShippingError } = await import("@/lib/shipping.shared.server");

    // 1. settings (pickup)
    const { data: settings } = await supabaseAdmin
      .from("shipping_settings")
      .select("local_pickup_enabled, free_shipping_min_value")
      .eq("id", 1)
      .maybeSingle();
    const pickupAvailable = !!settings?.local_pickup_enabled;

    // 2. produtos com dimensões
    const ids = Array.from(new Set(data.items.map((i) => i.productId)));
    const { data: products, error: pErr } = await supabaseAdmin
      .from("products")
      .select("id, name, weight, height, width, length, price, sale_price")
      .in("id", ids);
    if (pErr) throw new Error(pErr.message);

    const meProducts = data.items
      .map((it) => {
        const p = products?.find((x) => x.id === it.productId);
        if (!p) return null;
        const insurance = Number(p.sale_price ?? p.price ?? 0);
        return {
          id: p.id,
          width: Number(p.width ?? 11),
          height: Number(p.height ?? 2),
          length: Number(p.length ?? 16),
          weight: Number(p.weight ?? 0.3),
          insurance_value: insurance,
          quantity: it.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (meProducts.length === 0) {
      return { ok: false, options: [], message: "Produtos não encontrados", pickupAvailable };
    }

    // 3. provider ME
    try {
      const me = await getMelhorEnvioProvider();
      if (!me) {
        return {
          ok: false,
          options: [],
          pickupAvailable,
          message: pickupAvailable
            ? "Cálculo automático indisponível. Retirada local disponível."
            : "Cálculo de frete não disponível. Entre em contato com o lojista.",
        };
      }
      const quotes = await me.provider.quoteShipping({
        to_postal_code: data.toPostalCode,
        products: meProducts,
      });
      return {
        ok: true,
        pickupAvailable,
        options: quotes.map((q) => ({
          serviceId: q.id,
          name: q.name,
          company: q.company.name,
          price: Number(q.price),
          deliveryTime: q.delivery_time,
        })),
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro na cotação";
      await logShippingError("quoteShipping", message, { toPostalCode: data.toPostalCode });
      return { ok: false, options: [], pickupAvailable, message };
    }
  });

/**
 * Compra etiqueta no Melhor Envio para um pedido pago.
 * Admin-only.
 */
export const buyShippingLabel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { orderId: string }) => {
    if (!data?.orderId) throw new Error("orderId obrigatório");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getMelhorEnvioProvider, logShippingError } = await import("@/lib/shipping.shared.server");

    // 1. pedido
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("id, number, status, shipping_address, billing_address, customer_name, customer_email, customer_phone")
      .eq("id", data.orderId)
      .maybeSingle();
    if (!order) throw new Error("Pedido não encontrado");

    // 2. shipment já criado (a partir do checkout) com service_id em raw
    const { data: shipment } = await supabaseAdmin
      .from("shipments")
      .select("*")
      .eq("order_id", order.id)
      .eq("provider", "melhorenvio")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!shipment) throw new Error("Frete não selecionado no pedido");
    if (shipment.external_id) {
      return { ok: true, externalId: shipment.external_id, trackingCode: shipment.tracking_code };
    }
    const meta = (shipment.raw ?? {}) as { service_id?: number; service_name?: string };
    if (!meta.service_id) throw new Error("service_id ausente no frete selecionado");

    // 3. items + dimensões
    const { data: items } = await supabaseAdmin
      .from("order_items")
      .select("product_id, quantity, name_snapshot, unit_price")
      .eq("order_id", order.id);
    if (!items?.length) throw new Error("Pedido sem itens");

    const productIds = items.map((i) => i.product_id).filter((x): x is string => !!x);
    const { data: products } = await supabaseAdmin
      .from("products")
      .select("id, weight, height, width, length")
      .in("id", productIds);

    const me = await getMelhorEnvioProvider();
    if (!me) throw new Error("Melhor Envio não configurado");

    const { data: settings } = await supabaseAdmin
      .from("shipping_settings").select("origin_cep").eq("id", 1).maybeSingle();
    const fromCep = (me.cfg.from_postal_code ?? settings?.origin_cep ?? "").replace(/\D/g, "");
    if (!fromCep) throw new Error("CEP de origem não configurado");

    const { data: storeSettings } = await supabaseAdmin
      .from("store_settings").select("*").eq("id", 1).maybeSingle();

    const shipAddr = (order.shipping_address ?? {}) as Record<string, string>;
    const toCep = (shipAddr.cep ?? "").replace(/\D/g, "");

    const volumes = items.map((it) => {
      const p = products?.find((x) => x.id === it.product_id);
      return {
        weight: Number(p?.weight ?? 0.3) * it.quantity,
        height: Number(p?.height ?? 2),
        width: Number(p?.width ?? 11),
        length: Number(p?.length ?? 16),
      };
    });
    const insurance = items.reduce((s, it) => s + Number(it.unit_price) * it.quantity, 0);

    const senderName = (storeSettings as { name?: string } | null)?.name ?? "Loja";
    const senderPhone = (storeSettings as { phone?: string } | null)?.phone ?? "";
    const senderEmail = (storeSettings as { email?: string } | null)?.email ?? "";

    try {
      const result = await me.provider.buyLabel({
        serviceId: meta.service_id,
        to: {
          name: order.customer_name ?? "Cliente",
          phone: order.customer_phone ?? undefined,
          email: order.customer_email ?? undefined,
          postal_code: toCep,
          address: shipAddr.street ?? "",
          number: shipAddr.number ?? "S/N",
          complement: shipAddr.complement ?? undefined,
          district: shipAddr.neighborhood ?? "",
          city: shipAddr.city ?? "",
          state_abbr: shipAddr.state ?? "",
          country_id: "BR",
        },
        from: {
          name: senderName,
          phone: senderPhone || undefined,
          email: senderEmail || undefined,
          postal_code: fromCep,
          address: (storeSettings as { address_street?: string } | null)?.address_street ?? "Sem endereço",
          number: (storeSettings as { address_number?: string } | null)?.address_number ?? "S/N",
          district: (storeSettings as { address_neighborhood?: string } | null)?.address_neighborhood ?? "Centro",
          city: (storeSettings as { address_city?: string } | null)?.address_city ?? "",
          state_abbr: (storeSettings as { address_state?: string } | null)?.address_state ?? "",
          country_id: "BR",
        },
        products: items.map((it) => ({
          name: it.name_snapshot,
          quantity: it.quantity,
          unitary_value: Number(it.unit_price),
        })),
        volumes,
        options: { insurance_value: insurance, non_commercial: true },
      });

      await supabaseAdmin.from("shipments").update({
        external_id: result.externalId,
        tracking_code: result.trackingCode,
        status: result.status,
        label_url: result.printUrl,
        raw: { ...(shipment.raw as object), buy: result.raw } as never,
      }).eq("id", shipment.id);

      return { ok: true, externalId: result.externalId, trackingCode: result.trackingCode, printUrl: result.printUrl };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro Melhor Envio";
      await logShippingError("buyShippingLabel", message, { orderId: order.id });
      throw new Error(message);
    }
  });

/**
 * Atualiza status/rastreio de um shipment consultando ME.
 * Admin-only.
 */
export const refreshShippingStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { shipmentId: string }) => {
    if (!data?.shipmentId) throw new Error("shipmentId obrigatório");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getMelhorEnvioProvider } = await import("@/lib/shipping.shared.server");

    const { data: shipment } = await supabaseAdmin
      .from("shipments")
      .select("id, external_id, order_id, status")
      .eq("id", data.shipmentId)
      .maybeSingle();
    if (!shipment?.external_id) throw new Error("Etiqueta ainda não comprada");

    const me = await getMelhorEnvioProvider();
    if (!me) throw new Error("Melhor Envio não configurado");

    const status = await me.provider.getShipmentStatus(shipment.external_id);
    await supabaseAdmin.from("shipments").update({
      tracking_code: status.trackingCode ?? undefined,
      status: status.status,
      raw: { tracking: status.raw } as never,
    }).eq("id", shipment.id);

    // Se entregue → atualiza pedido
    if (["delivered", "entregue"].includes(status.status.toLowerCase())) {
      await supabaseAdmin.from("orders").update({ status: "delivered" }).eq("id", shipment.order_id);
    } else if (["posted", "enviado", "in_transit"].includes(status.status.toLowerCase())) {
      const { data: o } = await supabaseAdmin.from("orders").select("status").eq("id", shipment.order_id).maybeSingle();
      if (o?.status === "paid" || o?.status === "processing") {
        await supabaseAdmin.from("orders").update({ status: "shipped" }).eq("id", shipment.order_id);
      }
    }

    return { ok: true, status: status.status, trackingCode: status.trackingCode };
  });
