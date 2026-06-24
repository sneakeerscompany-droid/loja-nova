export interface StoreSettings {
  id: number;
  store_name: string | null;
  whatsapp: string | null;
  support_email: string | null;
  logo_bucket: string | null;
  logo_path: string | null;
  logo_height: number | null;
  favicon_bucket: string | null;
  favicon_path: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  tiktok_url: string | null;
  youtube_url: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  cep: string | null;
  updated_at: string;
}

export interface SeoSettings {
  id: number;
  meta_title: string | null;
  meta_description: string | null;
  og_bucket: string | null;
  og_path: string | null;
  canonical_url: string | null;
  updated_at: string;
}

export interface PaymentSettings {
  id: number;
  pix_enabled: boolean;
  card_enabled: boolean;
  boleto_enabled: boolean;
  installments_enabled: boolean;
  max_installments: number;
  updated_at: string;
}

export interface ShippingSettings {
  id: number;
  origin_cep: string | null;
  free_shipping_min_value: number | null;
  local_pickup_enabled: boolean;
  updated_at: string;
}
