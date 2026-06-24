export interface Banner {
  id: string;
  title: string | null;
  subtitle: string | null;
  button_text: string | null;
  button_link: string | null;
  placement: string | null;
  active: boolean;
  sort_order: number;
  starts_at: string | null;
  ends_at: string | null;
  desktop_bucket: string | null;
  desktop_path: string | null;
  desktop_filename: string | null;
  desktop_mime_type: string | null;
  desktop_size: number | null;
  desktop_alt: string | null;
  mobile_bucket: string | null;
  mobile_path: string | null;
  mobile_filename: string | null;
  mobile_mime_type: string | null;
  mobile_size: number | null;
  mobile_alt: string | null;
  created_at: string;
  updated_at: string;
}
