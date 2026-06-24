export type VariationType = "color" | "size" | "voltage" | "material" | "custom";

export interface ProductVariation {
  id: string;
  product_id: string;
  name: string;
  type: VariationType;
  sort_order: number;
  created_at: string;
}

export interface ProductVariationOption {
  id: string;
  variation_id: string;
  label: string;
  value: string | null;
  color_hex: string | null;
  sku: string | null;
  price_delta: number;
  stock: number;
  active: boolean;
  sort_order: number;
  created_at: string;
}

/** Combinação vendável (ex.: "Preto / P"). */
export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string | null;
  barcode: string | null;
  price: number | null;
  price_delta: number;
  stock: number;
  min_stock: number;
  active: boolean;
  weight_grams: number | null;
  length_cm: number | null;
  width_cm: number | null;
  height_cm: number | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductVariantOptionLink {
  variant_id: string;
  option_id: string;
}
