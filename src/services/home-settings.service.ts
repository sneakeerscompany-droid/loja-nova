// home-settings.service — leitura/escrita da tabela singleton public.home_settings.
// Mesma forma do settings.service: 1 linha id=1, RLS pública para SELECT,
// somente admin escreve.
//
// Nota: usamos `db.from("home_settings" as never)` porque os tipos gerados
// do Supabase só incluem essa tabela após a regeneração automática que
// segue a aplicação da migration. O cast some assim que os tipos atualizam.
import type { HomeSettings, HomeSettingsPatch } from "@/types/home";
import { db } from "./_client";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tbl = () => (db as any).from("home_settings");

export async function getHomeSettings(): Promise<HomeSettings | null> {
  const res = await tbl().select("*").eq("id", 1).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return (res.data as HomeSettings | null) ?? null;
}

export async function updateHomeSettings(patch: HomeSettingsPatch): Promise<HomeSettings> {
  const res = await tbl().update(patch).eq("id", 1).select().single();
  if (res.error) throw new Error(res.error.message);
  if (!res.data) throw new Error("Nenhum dado retornado");
  return res.data as HomeSettings;
}

