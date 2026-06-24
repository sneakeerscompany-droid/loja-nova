import type { Order, OrderItem, OrderStatus, OrderStatusHistory } from "@/types/order";
import { db } from "./_client";
import { unwrap } from "./_helpers";

export interface ListOrdersParams {
  status?: OrderStatus;
  customerId?: string;
  limit?: number;
  offset?: number;
}

export async function listOrders(params: ListOrdersParams = {}): Promise<Order[]> {
  let q = db.from("orders").select("*").order("created_at", { ascending: false });
  if (params.status) q = q.eq("status", params.status);
  if (params.customerId) q = q.eq("customer_id", params.customerId);
  if (params.limit !== undefined) {
    const offset = params.offset ?? 0;
    q = q.range(offset, offset + params.limit - 1);
  }
  return unwrap<Order[]>(await q);
}

export async function getOrder(id: string): Promise<Order | null> {
  const res = await db.from("orders").select("*").eq("id", id).maybeSingle();
  return res.data ?? null;
}

export async function getOrderByNumber(num: string): Promise<Order | null> {
  const res = await db.from("orders").select("*").eq("number", num).maybeSingle();
  return res.data ?? null;
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
  return unwrap<Order>(await db.from("orders").update({ status }).eq("id", id).select().single());
}

export async function listOrderItems(orderId: string): Promise<OrderItem[]> {
  return unwrap<OrderItem[]>(
    await db.from("order_items").select("*").eq("order_id", orderId).order("created_at"),
  );
}

export async function listOrderHistory(orderId: string): Promise<OrderStatusHistory[]> {
  return unwrap<OrderStatusHistory[]>(
    await db.from("order_status_history").select("*").eq("order_id", orderId).order("created_at"),
  );
}
