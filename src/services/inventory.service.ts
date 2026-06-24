// inventory.service — movimentos de estoque SEMPRE via inventory_movements.
// O trigger apply_inventory_movement aplica o delta no estoque do produto/opção
// e dispara stock_alerts quando necessário.
import type { InventoryMovement, InventoryMovementInput, StockAlert } from "@/types/inventory";
import { db } from "./_client";
import { unwrap } from "./_helpers";

export async function recordMovement(input: InventoryMovementInput): Promise<InventoryMovement> {
  return unwrap<InventoryMovement>(
    await db.from("inventory_movements").insert(input).select().single(),
  );
}

export async function listMovements(opts?: { productId?: string; limit?: number }): Promise<InventoryMovement[]> {
  let q = db.from("inventory_movements").select("*").order("created_at", { ascending: false });
  if (opts?.productId) q = q.eq("product_id", opts.productId);
  if (opts?.limit) q = q.limit(opts.limit);
  return unwrap<InventoryMovement[]>(await q);
}

export async function listStockAlerts(opts?: { unresolvedOnly?: boolean }): Promise<StockAlert[]> {
  let q = db.from("stock_alerts").select("*").order("created_at", { ascending: false });
  if (opts?.unresolvedOnly) q = q.eq("resolved", false);
  return unwrap<StockAlert[]>(await q);
}

export async function resolveStockAlert(id: string): Promise<void> {
  const res = await db.from("stock_alerts")
    .update({ resolved: true, resolved_at: new Date().toISOString() })
    .eq("id", id);
  if (res.error) throw new Error(res.error.message);
}
