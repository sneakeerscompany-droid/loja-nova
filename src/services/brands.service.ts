import type { Brand, BrandInput } from "@/types/brand";
import { db } from "./_client";
import { unwrap } from "./_helpers";

export async function listBrands(opts?: { onlyActive?: boolean }): Promise<Brand[]> {
  let q = db.from("brands").select("*").order("name");
  if (opts?.onlyActive) q = q.eq("active", true);
  return unwrap<Brand[]>(await q);
}

export async function getBrand(id: string): Promise<Brand | null> {
  const res = await db.from("brands").select("*").eq("id", id).maybeSingle();
  return res.data ?? null;
}

export async function getBrandBySlug(slug: string): Promise<Brand | null> {
  const res = await db.from("brands").select("*").eq("slug", slug).maybeSingle();
  return res.data ?? null;
}

export async function createBrand(input: BrandInput): Promise<Brand> {
  return unwrap<Brand>(await db.from("brands").insert(input).select().single());
}

export async function updateBrand(id: string, patch: Partial<Brand>): Promise<Brand> {
  return unwrap<Brand>(await db.from("brands").update(patch).eq("id", id).select().single());
}

export async function deleteBrand(id: string): Promise<void> {
  const res = await db.from("brands").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}
