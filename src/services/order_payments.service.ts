import type { Payment, Shipment } from "@/types/order_payments";
import { db } from "./_client";
import { unwrap } from "./_helpers";

export async function listOrderPayments(orderId: string): Promise<Payment[]> {
  return unwrap<Payment[]>(
    await db.from("payments").select("*").eq("order_id", orderId).order("created_at"),
  );
}

export async function listOrderShipments(orderId: string): Promise<Shipment[]> {
  return unwrap<Shipment[]>(
    await db.from("shipments").select("*").eq("order_id", orderId).order("created_at"),
  );
}

export async function updateOrderNotes(orderId: string, notes: string): Promise<void> {
  const res = await db.from("orders").update({ notes }).eq("id", orderId);
  if (res.error) throw new Error(res.error.message);
}

export async function updateShipmentTracking(
  shipmentId: string,
  tracking_code: string,
  status?: string,
): Promise<Shipment> {
  return unwrap<Shipment>(
    await db
      .from("shipments")
      .update({ tracking_code, ...(status ? { status } : {}) })
      .eq("id", shipmentId)
      .select()
      .single(),
  );
}

export async function createManualShipment(
  orderId: string,
  tracking_code: string,
): Promise<Shipment> {
  return unwrap<Shipment>(
    await db
      .from("shipments")
      .insert({
        order_id: orderId,
        provider: "manual",
        tracking_code,
        status: "shipped",
      })
      .select()
      .single(),
  );
}
