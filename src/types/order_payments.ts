export interface Payment {
  id: string;
  order_id: string;
  provider: string | null;
  method: "pix" | "card" | "boleto" | "manual" | null;
  status: string | null;
  amount: number;
  external_id: string | null;
  checkout_url: string | null;
  qr_code: string | null;
  qr_code_base64: string | null;
  raw: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface Shipment {
  id: string;
  order_id: string;
  provider: string | null;
  service_name: string | null;
  price: number | null;
  delivery_time: number | null;
  external_id: string | null;
  tracking_code: string | null;
  label_bucket: string | null;
  label_path: string | null;
  label_url: string | null;
  status: string | null;
  raw: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}
