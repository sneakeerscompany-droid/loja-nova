// Configurações editoriais da Home da loja (tabela singleton public.home_settings).
// Todas as seções são JSONB no banco, com defaults criados pela migration.

export interface HomeTopbar {
  bg_color: string;
  text_color: string;
  search_bg_color: string;
  search_text_color: string;
  search_icon_color: string;
  search_placeholder: string;
  show_wishlist: boolean;
  show_login: boolean;
  show_cart: boolean;
}

export interface HomeMenu {
  bg_color: string;
  text_color: string;
  hover_color: string;
  mobile_mode: "scroll" | "drawer";
}

export interface HomePromoBar {
  active: boolean;
  text: string;
  subtext: string;
  bg_color: string;
  text_color: string;
  link: string;
}

export interface HomePromoStrip {
  active: boolean;
  text: string;
  link: string;
  bg_color: string;
  text_color: string;
  border_color: string;
}

export interface HomeDailyDeals {
  active: boolean;
  title: string;
  side_text: string;
  bg_color: string;
  text_color: string;
  duration_minutes: number;
}

export interface HomeProductCard {
  discount_bg_color: string;
  discount_text_color: string;
  star_color: string;
  price_color: string;
  pix_color: string;
  show_stars: boolean;
  show_pix: boolean;
  show_installments: boolean;
}

export interface HomeFooter {
  bg_color: string;
  text_color: string;
  heading_color: string;
  muted_color: string;
  border_color: string;
  show_socials: boolean;
  icon_style: "mono" | "color";
  show_payment_badges: boolean;
  show_security_badges: boolean;
}

export interface HomeSettings {
  id: number;
  topbar: HomeTopbar;
  menu: HomeMenu;
  promo_bar: HomePromoBar;
  promo_strips: HomePromoStrip[];
  daily_deals: HomeDailyDeals;
  product_card: HomeProductCard;
  footer: HomeFooter;
  updated_at: string;
}

export type HomeSettingsPatch = Partial<
  Pick<HomeSettings, "topbar" | "menu" | "promo_bar" | "promo_strips" | "daily_deals" | "product_card" | "footer">
>;
