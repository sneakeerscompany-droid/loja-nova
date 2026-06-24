import type { Page } from "@/types/page";
import { db } from "./_client";
import { unwrap } from "./_helpers";

export async function listPages(opts?: { publishedOnly?: boolean }): Promise<Page[]> {
  let q = db.from("pages").select("*").order("title");
  if (opts?.publishedOnly) q = q.eq("published", true);
  return unwrap<Page[]>(await q);
}

export async function getPage(id: string): Promise<Page | null> {
  const res = await db.from("pages").select("*").eq("id", id).maybeSingle();
  return res.data ?? null;
}

export async function getPageBySlug(slug: string): Promise<Page | null> {
  const res = await db.from("pages").select("*").eq("slug", slug).maybeSingle();
  return res.data ?? null;
}

export async function createPage(input: Partial<Page> & { title: string; slug: string }): Promise<Page> {
  return unwrap<Page>(await db.from("pages").insert(input).select().single());
}

export async function updatePage(id: string, patch: Partial<Page>): Promise<Page> {
  return unwrap<Page>(await db.from("pages").update(patch).eq("id", id).select().single());
}

export async function deletePage(id: string): Promise<void> {
  const res = await db.from("pages").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}
