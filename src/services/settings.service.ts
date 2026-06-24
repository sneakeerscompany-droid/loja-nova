// settings.service — cache singleton em memória (módulo) para evitar
// requisições repetidas dentro do mesmo ciclo de vida da app.
import type {
  StoreSettings,
  SeoSettings,
  PaymentSettings,
  ShippingSettings,
} from "@/types/settings";
import type { ThemeSettings } from "@/types/theme";
import { db } from "./_client";
import { unwrap } from "./_helpers";

interface Cache {
  store?: StoreSettings;
  theme?: ThemeSettings;
  seo?: SeoSettings;
  payment?: PaymentSettings;
  shipping?: ShippingSettings;
  loaded: boolean;
}

const cache: Cache = { loaded: false };

export async function bootstrapSettings(): Promise<void> {
  const [store, theme, seo, payment, shipping] = await Promise.all([
    db.from("store_settings").select("*").eq("id", 1).maybeSingle(),
    db.from("theme_settings").select("*").eq("id", 1).maybeSingle(),
    db.from("seo_settings").select("*").eq("id", 1).maybeSingle(),
    db.from("payment_settings").select("*").eq("id", 1).maybeSingle(),
    db.from("shipping_settings").select("*").eq("id", 1).maybeSingle(),
  ]);
  cache.store = store.data ?? undefined;
  cache.theme = theme.data ?? undefined;
  cache.seo = seo.data ?? undefined;
  cache.payment = payment.data ?? undefined;
  cache.shipping = shipping.data ?? undefined;
  cache.loaded = true;
}

export function invalidateSettings(): void {
  cache.store = undefined;
  cache.theme = undefined;
  cache.seo = undefined;
  cache.payment = undefined;
  cache.shipping = undefined;
  cache.loaded = false;
}

export async function getStoreSettings(): Promise<StoreSettings | null> {
  if (cache.store) return cache.store;
  const res = await db.from("store_settings").select("*").eq("id", 1).maybeSingle();
  cache.store = res.data ?? undefined;
  return cache.store ?? null;
}

export async function updateStoreSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
  const res = await db.from("store_settings").update(patch).eq("id", 1).select().single();
  const data = unwrap<StoreSettings>(res);
  cache.store = data;
  return data;
}

export async function getThemeSettings(): Promise<ThemeSettings | null> {
  if (cache.theme) return cache.theme;
  const res = await db.from("theme_settings").select("*").eq("id", 1).maybeSingle();
  cache.theme = res.data ?? undefined;
  return cache.theme ?? null;
}

export async function updateThemeSettings(patch: Partial<ThemeSettings>): Promise<ThemeSettings> {
  const res = await db.from("theme_settings").update(patch).eq("id", 1).select().single();
  const data = unwrap<ThemeSettings>(res);
  cache.theme = data;
  return data;
}

export async function getSeoSettings(): Promise<SeoSettings | null> {
  if (cache.seo) return cache.seo;
  const res = await db.from("seo_settings").select("*").eq("id", 1).maybeSingle();
  cache.seo = res.data ?? undefined;
  return cache.seo ?? null;
}

export async function updateSeoSettings(patch: Partial<SeoSettings>): Promise<SeoSettings> {
  const res = await db.from("seo_settings").update(patch).eq("id", 1).select().single();
  const data = unwrap<SeoSettings>(res);
  cache.seo = data;
  return data;
}

export async function getPaymentSettings(): Promise<PaymentSettings | null> {
  if (cache.payment) return cache.payment;
  const res = await db.from("payment_settings").select("*").eq("id", 1).maybeSingle();
  cache.payment = res.data ?? undefined;
  return cache.payment ?? null;
}

export async function updatePaymentSettings(patch: Partial<PaymentSettings>): Promise<PaymentSettings> {
  const res = await db.from("payment_settings").update(patch).eq("id", 1).select().single();
  const data = unwrap<PaymentSettings>(res);
  cache.payment = data;
  return data;
}

export async function getShippingSettings(): Promise<ShippingSettings | null> {
  if (cache.shipping) return cache.shipping;
  const res = await db.from("shipping_settings").select("*").eq("id", 1).maybeSingle();
  cache.shipping = res.data ?? undefined;
  return cache.shipping ?? null;
}

export async function updateShippingSettings(patch: Partial<ShippingSettings>): Promise<ShippingSettings> {
  const res = await db.from("shipping_settings").update(patch).eq("id", 1).select().single();
  const data = unwrap<ShippingSettings>(res);
  cache.shipping = data;
  return data;
}
