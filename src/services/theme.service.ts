// theme.service — aplica CSS variables APENAS no storefront.
// Admin nunca é afetado: as variáveis são escritas em [data-storefront],
// não em :root.
import type { ThemeSettings } from "@/types/theme";
import { getThemeSettings, invalidateSettings } from "./settings.service";

const CSS_VAR_MAP: Record<keyof Pick<ThemeSettings,
  | "background_color" | "primary_color" | "secondary_color"
  | "accent_color" | "success_color" | "text_color"
  | "font_family" | "border_radius" | "container_width"
  | "card_style" | "button_style">, string> = {
  background_color: "--sf-bg",
  primary_color: "--sf-primary",
  secondary_color: "--sf-secondary",
  accent_color: "--sf-accent",
  success_color: "--sf-success",
  text_color: "--sf-text",
  font_family: "--sf-font",
  border_radius: "--sf-radius",
  container_width: "--sf-container",
  card_style: "--sf-card",
  button_style: "--sf-button",
};

function getStorefrontRoot(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  return document.querySelector<HTMLElement>("[data-storefront]");
}

export async function loadTheme(): Promise<ThemeSettings | null> {
  return getThemeSettings();
}

export function applyThemeVars(theme: ThemeSettings): void {
  const root = getStorefrontRoot();
  if (!root) return;
  for (const [key, cssVar] of Object.entries(CSS_VAR_MAP)) {
    const value = theme[key as keyof typeof CSS_VAR_MAP];
    if (value !== undefined && value !== null) {
      root.style.setProperty(cssVar, String(value));
    }
  }
}

export function clearThemeVars(): void {
  const root = getStorefrontRoot();
  if (!root) return;
  for (const cssVar of Object.values(CSS_VAR_MAP)) {
    root.style.removeProperty(cssVar);
  }
}

export function invalidateTheme(): void {
  invalidateSettings();
  clearThemeVars();
}
