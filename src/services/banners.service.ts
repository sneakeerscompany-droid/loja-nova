import type { Banner } from "@/types/banner";
import { db } from "./_client";
import { unwrap } from "./_helpers";

export async function listBanners(opts?: { activeOnly?: boolean; placement?: string }): Promise<Banner[]> {
  let q = db.from("banners").select("*").order("sort_order");
  if (opts?.activeOnly) q = q.eq("active", true);
  if (opts?.placement) q = q.eq("placement", opts.placement);
  return unwrap<Banner[]>(await q);
}

export async function getBanner(id: string): Promise<Banner | null> {
  const res = await db.from("banners").select("*").eq("id", id).maybeSingle();
  return res.data ?? null;
}

export async function createBanner(input: Partial<Banner>): Promise<Banner> {
  return unwrap<Banner>(await db.from("banners").insert(input).select().single());
}

export async function updateBanner(id: string, patch: Partial<Banner>): Promise<Banner> {
  return unwrap<Banner>(await db.from("banners").update(patch).eq("id", id).select().single());
}

export async function deleteBanner(id: string): Promise<void> {
  const res = await db.from("banners").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}
