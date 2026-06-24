import type { Category, CategoryInput } from "@/types/category";
import { db } from "./_client";
import { unwrap } from "./_helpers";

export async function listCategories(opts?: { onlyActive?: boolean }): Promise<Category[]> {
  let q = db.from("categories").select("*").order("sort_order");
  if (opts?.onlyActive) q = q.eq("active", true);
  return unwrap<Category[]>(await q);
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const res = await db.from("categories").select("*").eq("slug", slug).maybeSingle();
  return res.data ?? null;
}

export async function getCategory(id: string): Promise<Category | null> {
  const res = await db.from("categories").select("*").eq("id", id).maybeSingle();
  return res.data ?? null;
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  return unwrap<Category>(await db.from("categories").insert(input).select().single());
}

export async function updateCategory(id: string, patch: Partial<Category>): Promise<Category> {
  return unwrap<Category>(await db.from("categories").update(patch).eq("id", id).select().single());
}

export async function deleteCategory(id: string): Promise<void> {
  const res = await db.from("categories").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}
