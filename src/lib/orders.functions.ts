import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Dados mínimos e seguros para a área pós-compra do cliente.
 * NUNCA inclua label_url, raw payloads ou metadados internos.
 */
export interface PublicOrderItem {
  id: string;
  name_snapshot: string;
  sku_snapshot: string | null;
  image_snapshot: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface PublicOrderPayment {
  provider: string | null;
  method: string | null;
  status: string | null;
  amount: number;
}

export interface PublicOrderShipment {
  provider: string | null;
  service_name: string | null;
  price: number | null;
  delivery_time: number | null;
  tracking_code: string | null;
  status: string | null;
}

export interface PublicOrderAddress {
  name?: string;
  phone?: string;
  cep?: string;
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
}

export interface PublicOrderView {
  number: string;
  status: string;
  created_at: string;
  customer_name: string | null;
  customer_email: string | null;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  total: number;
  coupon_code: string | null;
  payment_method: string | null;
  shipping_method: string | null;
  shipping_address: PublicOrderAddress | null;
  items: PublicOrderItem[];
  payment: PublicOrderPayment | null;
  shipment: PublicOrderShipment | null;
}

function pickItem(row: Record<string, unknown>): PublicOrderItem {
  return {
    id: row.id as string,
    name_snapshot: (row.name_snapshot as string) ?? "",
    sku_snapshot: (row.sku_snapshot as string | null) ?? null,
    image_snapshot: (row.image_snapshot as string | null) ?? null,
    quantity: Number(row.quantity ?? 0),
    unit_price: Number(row.unit_price ?? 0),
    total_price: Number(row.total_price ?? 0),
  };
}

function pickPayment(row: Record<string, unknown> | null | undefined): PublicOrderPayment | null {
  if (!row) return null;
  return {
    provider: (row.provider as string | null) ?? null,
    method: (row.method as string | null) ?? null,
    status: (row.status as string | null) ?? null,
    amount: Number(row.amount ?? 0),
  };
}

function pickShipment(row: Record<string, unknown> | null | undefined): PublicOrderShipment | null {
  if (!row) return null;
  return {
    provider: (row.provider as string | null) ?? null,
    service_name: (row.service_name as string | null) ?? null,
    price: row.price == null ? null : Number(row.price),
    delivery_time: row.delivery_time == null ? null : Number(row.delivery_time),
    tracking_code: (row.tracking_code as string | null) ?? null,
    status: (row.status as string | null) ?? null,
  };
}

async function buildView(supabase: any, orderRow: any): Promise<PublicOrderView> {
  const [itemsRes, payRes, shipRes] = await Promise.all([
    supabase.from("order_items").select("*").eq("order_id", orderRow.id).order("created_at"),
    supabase.from("payments").select("*").eq("order_id", orderRow.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("shipments").select("*").eq("order_id", orderRow.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  return {
    number: orderRow.number,
    status: orderRow.status,
    created_at: orderRow.created_at,
    customer_name: orderRow.customer_name ?? null,
    customer_email: orderRow.customer_email ?? null,
    subtotal: Number(orderRow.subtotal ?? 0),
    discount_total: Number(orderRow.discount_total ?? 0),
    shipping_total: Number(orderRow.shipping_total ?? 0),
    total: Number(orderRow.total ?? 0),
    coupon_code: orderRow.coupon_code ?? null,
    payment_method: orderRow.payment_method ?? null,
    shipping_method: orderRow.shipping_method ?? null,
    shipping_address: orderRow.shipping_address ?? null,
    items: ((itemsRes.data as any[]) ?? []).map(pickItem),
    payment: pickPayment(payRes.data as any),
    shipment: pickShipment(shipRes.data as any),
  };
}

/**
 * Lookup público pelo número do pedido (pós-compra).
 * Retorna apenas dados seguros — sem etiqueta, sem payload bruto.
 */
export const getPublicOrderByNumber = createServerFn({ method: "POST" })
  .inputValidator((d: { number: string }) => {
    if (!d?.number || typeof d.number !== "string") throw new Error("Número inválido");
    if (d.number.length > 40) throw new Error("Número inválido");
    return { number: d.number };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const res = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("number", data.number)
      .maybeSingle();
    if (!res.data) return null;
    return await buildView(supabaseAdmin, res.data);
  });

export interface MyOrderSummary {
  number: string;
  status: string;
  total: number;
  created_at: string;
  item_count: number;
}

/** Lista os pedidos do usuário autenticado (via customers.user_id). */
export const listMyOrders = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    const cust = await supabase
      .from("customers")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();
    if (!cust.data) return [] as MyOrderSummary[];
    const orders = await supabase
      .from("orders")
      .select("number,status,total,created_at,id")
      .eq("customer_id", cust.data.id)
      .order("created_at", { ascending: false })
      .limit(50);
    const rows = (orders.data as any[]) ?? [];
    if (rows.length === 0) return [] as MyOrderSummary[];
    const ids = rows.map((r) => r.id);
    const items = await supabase
      .from("order_items")
      .select("order_id,quantity")
      .in("order_id", ids);
    const counts = new Map<string, number>();
    for (const it of (items.data as any[]) ?? []) {
      counts.set(it.order_id, (counts.get(it.order_id) ?? 0) + Number(it.quantity ?? 0));
    }
    return rows.map<MyOrderSummary>((r) => ({
      number: r.number,
      status: r.status,
      total: Number(r.total ?? 0),
      created_at: r.created_at,
      item_count: counts.get(r.id) ?? 0,
    }));
  });

/** Detalhe de pedido do usuário autenticado — protegido por user_id. */
export const getMyOrderByNumber = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { number: string }) => {
    if (!d?.number || typeof d.number !== "string") throw new Error("Número inválido");
    return { number: d.number };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    const cust = await supabase
      .from("customers")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();
    if (!cust.data) return null;
    const res = await supabase
      .from("orders")
      .select("*")
      .eq("number", data.number)
      .eq("customer_id", cust.data.id)
      .maybeSingle();
    if (!res.data) return null;
    return await buildView(supabase, res.data);
  });
