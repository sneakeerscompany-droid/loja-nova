export type ThemeFont = "Outfit" | "Inter" | "Poppins" | "Montserrat" | "Roboto";

export interface ThemeSettings {
  id: number;
  background_color: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  success_color: string;
  text_color: string;
  font_family: ThemeFont;
  border_radius: string;
  container_width: string;
  card_style: string;
  button_style: string;
  updated_at: string;
}
