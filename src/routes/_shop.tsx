import { createFileRoute, Outlet } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { useTheme } from "@/hooks/useTheme";
import { useThemeSettings, useStoreSettings, SETTINGS_KEYS } from "@/hooks/useAppSettings";
import { useHomeSettings, HOME_SETTINGS_KEY } from "@/hooks/useHomeSettings";
import * as settings from "@/services/settings.service";
import * as homeSvc from "@/services/home-settings.service";
import { Header } from "@/components/shop/Header";
import { Footer } from "@/components/shop/Footer";
import { WhatsAppFloat } from "@/components/shop/WhatsAppFloat";
import { ScrollToTop } from "@/components/shop/ScrollToTop";

// Defaults idênticos aos do schema (public.theme_settings + home_settings)
// Aplicados no primeiro paint para evitar flash visual ao recarregar.
const SF_DEFAULTS = {
  bg: "#ffffff",
  text: "#111111",
  primary: "#111111",
  secondary: "#1f2937",
  accent: "#f97316",
  success: "#16a34a",
  font: "Outfit",
  radius: "0.5rem",
  container: "1500px",
  card: "elevated",
  button: "solid",
};

export const Route = createFileRoute("/_shop")({
  // Prefetch das settings críticas — garante 1º paint com tema correto,
  // sem flash da loja "padrão". Falhas viram defaults (sem quebrar SSR).
  loader: async ({ context }) => {
    await Promise.allSettled([
      context.queryClient.ensureQueryData({
        queryKey: SETTINGS_KEYS.store,
        queryFn: settings.getStoreSettings,
      }),
      context.queryClient.ensureQueryData({
        queryKey: SETTINGS_KEYS.theme,
        queryFn: settings.getThemeSettings,
      }),
      context.queryClient.ensureQueryData({
        queryKey: HOME_SETTINGS_KEY,
        queryFn: homeSvc.getHomeSettings,
      }),
    ]);
  },
  component: ShopLayout,
});

function ShopLayout() {
  // useTheme continua aplicando CSS vars no [data-storefront] para
  // componentes que leem var(--sf-*). useThemeSettings já vem hidratado
  // pelo loader → sem flash.
  useTheme();
  const { data: theme } = useThemeSettings();
  // Pré-carrega para preencher caches do Header/Home antes do 1º paint.
  useStoreSettings();
  useHomeSettings();

  const style: CSSProperties & Record<string, string> = {
    background: theme?.background_color ?? SF_DEFAULTS.bg,
    color: theme?.text_color ?? SF_DEFAULTS.text,
    fontFamily: `${theme?.font_family ?? SF_DEFAULTS.font}, 'Outfit', system-ui, sans-serif`,
    // CSS vars aplicados inline → disponíveis já no primeiro paint
    "--sf-bg": theme?.background_color ?? SF_DEFAULTS.bg,
    "--sf-text": theme?.text_color ?? SF_DEFAULTS.text,
    "--sf-primary": theme?.primary_color ?? SF_DEFAULTS.primary,
    "--sf-secondary": theme?.secondary_color ?? SF_DEFAULTS.secondary,
    "--sf-accent": theme?.accent_color ?? SF_DEFAULTS.accent,
    "--sf-success": theme?.success_color ?? SF_DEFAULTS.success,
    "--sf-font": theme?.font_family ?? SF_DEFAULTS.font,
    "--sf-radius": theme?.border_radius ?? SF_DEFAULTS.radius,
    "--sf-container": theme?.container_width ?? SF_DEFAULTS.container,
    "--sf-card": theme?.card_style ?? SF_DEFAULTS.card,
    "--sf-button": theme?.button_style ?? SF_DEFAULTS.button,
  };

  return (
    <div data-storefront className="flex min-h-screen flex-col" style={style}>
      <Header />
      <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 sm:px-6 md:px-8 md:py-10">
        <Outlet />
      </main>
      <Footer />
      <WhatsAppFloat />
      <ScrollToTop />
    </div>
  );
}
