import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as settings from "@/services/settings.service";
import type { StoreSettings, SeoSettings, PaymentSettings, ShippingSettings } from "@/types/settings";
import type { ThemeSettings } from "@/types/theme";

export const SETTINGS_KEYS = {
  store: ["settings", "store"] as const,
  theme: ["settings", "theme"] as const,
  seo: ["settings", "seo"] as const,
  payment: ["settings", "payment"] as const,
  shipping: ["settings", "shipping"] as const,
};

export function useStoreSettings() {
  return useQuery({ queryKey: SETTINGS_KEYS.store, queryFn: settings.getStoreSettings });
}
export function useUpdateStoreSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<StoreSettings>) => settings.updateStoreSettings(patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: SETTINGS_KEYS.store }),
  });
}

export function useThemeSettings() {
  return useQuery({ queryKey: SETTINGS_KEYS.theme, queryFn: settings.getThemeSettings });
}
export function useUpdateThemeSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<ThemeSettings>) => settings.updateThemeSettings(patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: SETTINGS_KEYS.theme }),
  });
}

export function useSeoSettings() {
  return useQuery({ queryKey: SETTINGS_KEYS.seo, queryFn: settings.getSeoSettings });
}
export function useUpdateSeoSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<SeoSettings>) => settings.updateSeoSettings(patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: SETTINGS_KEYS.seo }),
  });
}

export function usePaymentSettings() {
  return useQuery({ queryKey: SETTINGS_KEYS.payment, queryFn: settings.getPaymentSettings });
}
export function useUpdatePaymentSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<PaymentSettings>) => settings.updatePaymentSettings(patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: SETTINGS_KEYS.payment }),
  });
}

export function useShippingSettings() {
  return useQuery({ queryKey: SETTINGS_KEYS.shipping, queryFn: settings.getShippingSettings });
}
export function useUpdateShippingSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<ShippingSettings>) => settings.updateShippingSettings(patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: SETTINGS_KEYS.shipping }),
  });
}

/** Agrupador: todas as settings de uma vez. */
export function useAppSettings() {
  const store = useStoreSettings();
  const theme = useThemeSettings();
  const seo = useSeoSettings();
  const payment = usePaymentSettings();
  const shipping = useShippingSettings();
  return {
    store, theme, seo, payment, shipping,
    isLoading: store.isLoading || theme.isLoading || seo.isLoading || payment.isLoading || shipping.isLoading,
  };
}
