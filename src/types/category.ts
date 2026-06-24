export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parent_id: string | null;
  active: boolean;
  sort_order: number;
  image_bucket: string | null;
  image_path: string | null;
  image_filename: string | null;
  image_mime_type: string | null;
  image_size: number | null;
  image_alt: string | null;
  created_at: string;
  updated_at: string;
}

export type CategoryInput = Partial<Omit<Category, "id" | "created_at" | "updated_at">> & {
  name: string;
  slug: string;
};
