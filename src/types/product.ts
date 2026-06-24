export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  short_description: string | null;
  price: number;
  sale_price: number | null;
  compare_price: number | null;
  stock: number;
  min_stock: number;
  sku: string | null;
  weight: number | null;
  height: number | null;
  width: number | null;
  length: number | null;
  category_id: string | null;
  brand_id: string | null;
  active: boolean;
  featured: boolean;
  new_product: boolean;
  seo_title: string | null;
  seo_description: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export type ProductInput = Partial<Omit<Product, "id" | "created_at" | "updated_at">> & {
  name: string;
  slug: string;
  price: number;
};

export interface ProductAttribute {
  id: string;
  product_id: string;
  name: string;
  value: string;
  sort_order: number;
}
