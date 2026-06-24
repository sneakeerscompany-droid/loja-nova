export type InventoryReason = "sale" | "restock" | "adjustment" | "return" | "cancel";

export interface InventoryMovement {
  id: string;
  product_id: string | null;
  variation_option_id: string | null;
  variant_id: string | null;
  qty_delta: number;
  reason: InventoryReason;
  note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface StockAlert {
  id: string;
  product_id: string | null;
  variation_option_id: string | null;
  current_stock: number;
  min_stock: number;
  resolved: boolean;
  created_at: string;
  resolved_at: string | null;
}

export interface InventoryMovementInput {
  product_id?: string | null;
  variation_option_id?: string | null;
  variant_id?: string | null;
  qty_delta: number;
  reason: InventoryReason;
  note?: string | null;
}
