export type OrderStatus =
  | "pending" | "paid" | "processing" | "shipped"
  | "delivered" | "canceled" | "refunded" | "payment_failed";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendente",
  paid: "Pago",
  processing: "Em separação",
  shipped: "Enviado",
  delivered: "Entregue",
  canceled: "Cancelado",
  refunded: "Reembolsado",
  payment_failed: "Falha no pagamento",
};

export type PaymentMethod = "pix" | "card" | "boleto" | "manual";


export interface OrderAddress {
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

export interface Order {
  id: string;
  number: string | null;
  customer_id: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  status: OrderStatus;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  total: number;
  coupon_code: string | null;
  payment_method: PaymentMethod | null;
  shipping_method: string | null;
  shipping_address: OrderAddress | null;
  billing_address: OrderAddress | null;
  notes: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variation_option_id: string | null;
  variant_id: string | null;
  name_snapshot: string;
  sku_snapshot: string | null;
  image_snapshot: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: string;
}


export interface OrderStatusHistory {
  id: string;
  order_id: string;
  old_status: OrderStatus | null;
  new_status: OrderStatus;
  note: string | null;
  changed_by: string | null;
  created_at: string;
}
