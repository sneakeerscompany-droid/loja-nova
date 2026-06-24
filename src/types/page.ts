export interface Page {
  id: string;
  title: string;
  slug: string;
  content: string | null;
  published: boolean;
  seo_title: string | null;
  seo_description: string | null;
  og_bucket: string | null;
  og_path: string | null;
  og_filename: string | null;
  og_mime_type: string | null;
  og_size: number | null;
  og_alt: string | null;
  created_at: string;
  updated_at: string;
}
