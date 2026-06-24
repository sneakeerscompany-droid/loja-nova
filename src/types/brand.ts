export interface Brand {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  active: boolean;
  logo_bucket: string | null;
  logo_path: string | null;
  logo_filename: string | null;
  logo_mime_type: string | null;
  logo_size: number | null;
  logo_alt: string | null;
  created_at: string;
  updated_at: string;
}

export type BrandInput = Partial<Omit<Brand, "id" | "created_at" | "updated_at">> & {
  name: string;
  slug: string;
};
