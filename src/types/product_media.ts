interface BaseMedia {
  id: string;
  product_id: string;
  bucket: string;
  path: string;
  filename: string | null;
  mime_type: string | null;
  size: number | null;
  alt_text: string | null;
  sort_order: number;
  is_main: boolean;
  created_at: string;
}

export type ProductImage = BaseMedia;
export type ProductVideo = BaseMedia;
