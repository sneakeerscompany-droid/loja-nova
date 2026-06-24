import type { Product, ProductInput, ProductAttribute } from "@/types/product";
import type { ProductImage, ProductVideo } from "@/types/product_media";
import type {
  ProductVariation,
  ProductVariationOption,
  ProductVariant,
  VariationType,
} from "@/types/product_variation";
import { db } from "./_client";
import { unwrap } from "./_helpers";


export interface ListProductsParams {
  onlyActive?: boolean;
  categoryId?: string;
  brandId?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

export async function listProducts(params: ListProductsParams = {}): Promise<Product[]> {
  let q = db.from("products").select("*").order("created_at", { ascending: false });
  if (params.onlyActive) q = q.eq("active", true);
  if (params.categoryId) q = q.eq("category_id", params.categoryId);
  if (params.brandId) q = q.eq("brand_id", params.brandId);
  if (params.search) q = q.ilike("name", `%${params.search}%`);
  if (params.limit !== undefined) {
    const offset = params.offset ?? 0;
    q = q.range(offset, offset + params.limit - 1);
  }
  return unwrap<Product[]>(await q);
}

export async function getProduct(id: string): Promise<Product | null> {
  const res = await db.from("products").select("*").eq("id", id).maybeSingle();
  return res.data ?? null;
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const res = await db.from("products").select("*").eq("slug", slug).maybeSingle();
  return res.data ?? null;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  return unwrap<Product>(await db.from("products").insert(input).select().single());
}

export async function updateProduct(id: string, patch: Partial<Product>): Promise<Product> {
  return unwrap<Product>(await db.from("products").update(patch).eq("id", id).select().single());
}

export async function deleteProduct(id: string): Promise<void> {
  const res = await db.from("products").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}

/** Duplica um produto (campos básicos). Não copia mídia/variações. */
export async function duplicateProduct(id: string): Promise<Product> {
  const src = await getProduct(id);
  if (!src) throw new Error("Produto não encontrado");
  const {
    id: _id, created_at: _c, updated_at: _u, ...rest
  } = src;
  const copy: ProductInput = {
    ...rest,
    name: `${src.name} (cópia)`,
    slug: `${src.slug}-copy-${Date.now()}`,
    active: false,
  };
  return createProduct(copy);
}

// ---------- imagens ----------
export async function listProductImages(productId: string): Promise<ProductImage[]> {
  return unwrap<ProductImage[]>(
    await db.from("product_images").select("*").eq("product_id", productId).order("sort_order"),
  );
}
export async function addProductImage(image: Omit<ProductImage, "id" | "created_at">): Promise<ProductImage> {
  return unwrap<ProductImage>(await db.from("product_images").insert(image).select().single());
}
export async function updateProductImage(id: string, patch: Partial<ProductImage>): Promise<ProductImage> {
  return unwrap<ProductImage>(await db.from("product_images").update(patch).eq("id", id).select().single());
}
export async function setMainProductImage(productId: string, imageId: string): Promise<void> {
  await db.from("product_images").update({ is_main: false }).eq("product_id", productId);
  const res = await db.from("product_images").update({ is_main: true }).eq("id", imageId);
  if (res.error) throw new Error(res.error.message);
}
export async function removeProductImage(id: string): Promise<void> {
  const res = await db.from("product_images").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}

// ---------- vídeos ----------
export async function listProductVideos(productId: string): Promise<ProductVideo[]> {
  return unwrap<ProductVideo[]>(
    await db.from("product_videos").select("*").eq("product_id", productId).order("sort_order"),
  );
}
export async function addProductVideo(video: Omit<ProductVideo, "id" | "created_at">): Promise<ProductVideo> {
  return unwrap<ProductVideo>(await db.from("product_videos").insert(video).select().single());
}
export async function updateProductVideo(id: string, patch: Partial<ProductVideo>): Promise<ProductVideo> {
  return unwrap<ProductVideo>(await db.from("product_videos").update(patch).eq("id", id).select().single());
}
export async function setMainProductVideo(productId: string, videoId: string): Promise<void> {
  await db.from("product_videos").update({ is_main: false }).eq("product_id", productId);
  const res = await db.from("product_videos").update({ is_main: true }).eq("id", videoId);
  if (res.error) throw new Error(res.error.message);
}
export async function removeProductVideo(id: string): Promise<void> {
  const res = await db.from("product_videos").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}

// ---------- variações ----------
export interface VariationInput {
  product_id: string;
  name: string;
  type: VariationType;
  sort_order?: number;
}

export async function listProductVariations(productId: string): Promise<ProductVariation[]> {
  return unwrap<ProductVariation[]>(
    await db.from("product_variations").select("*").eq("product_id", productId).order("sort_order"),
  );
}
export async function createVariation(input: VariationInput): Promise<ProductVariation> {
  return unwrap<ProductVariation>(
    await db.from("product_variations").insert(input).select().single(),
  );
}
export async function updateVariation(id: string, patch: Partial<ProductVariation>): Promise<ProductVariation> {
  return unwrap<ProductVariation>(
    await db.from("product_variations").update(patch).eq("id", id).select().single(),
  );
}
export async function deleteVariation(id: string): Promise<void> {
  const res = await db.from("product_variations").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}

export type VariationOptionInput = Omit<
  ProductVariationOption,
  "id" | "created_at" | "color_hex"
> & { color_hex?: string | null };


export async function listVariationOptions(variationId: string): Promise<ProductVariationOption[]> {
  return unwrap<ProductVariationOption[]>(
    await db.from("product_variation_options").select("*").eq("variation_id", variationId).order("sort_order"),
  );
}
export async function createVariationOption(input: VariationOptionInput): Promise<ProductVariationOption> {
  return unwrap<ProductVariationOption>(
    await db.from("product_variation_options").insert(input).select().single(),
  );
}
export async function updateVariationOption(
  id: string,
  patch: Partial<ProductVariationOption>,
): Promise<ProductVariationOption> {
  return unwrap<ProductVariationOption>(
    await db.from("product_variation_options").update(patch).eq("id", id).select().single(),
  );
}
export async function deleteVariationOption(id: string): Promise<void> {
  const res = await db.from("product_variation_options").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}

// ---------- combinações vendáveis (product_variants) ----------
export interface ProductVariantInput {
  product_id: string;
  sku?: string | null;
  barcode?: string | null;
  price?: number | null;
  price_delta?: number;
  stock?: number;
  min_stock?: number;
  active?: boolean;
  weight_grams?: number | null;
  length_cm?: number | null;
  width_cm?: number | null;
  height_cm?: number | null;
  sort_order?: number;
}

export async function listProductVariants(productId: string): Promise<ProductVariant[]> {
  return unwrap<ProductVariant[]>(
    await db.from("product_variants").select("*").eq("product_id", productId).order("sort_order"),
  );
}

export async function listVariantOptionLinks(productId: string): Promise<Array<{ variant_id: string; option_id: string }>> {
  const variants = await listProductVariants(productId);
  if (variants.length === 0) return [];
  const ids = variants.map((v) => v.id);
  return unwrap(
    await db.from("product_variant_options").select("variant_id, option_id").in("variant_id", ids),
  );
}

export async function createProductVariant(input: ProductVariantInput): Promise<ProductVariant> {
  return unwrap<ProductVariant>(
    await db.from("product_variants").insert(input).select().single(),
  );
}

export async function updateProductVariant(id: string, patch: Partial<ProductVariant>): Promise<ProductVariant> {
  return unwrap<ProductVariant>(
    await db.from("product_variants").update(patch).eq("id", id).select().single(),
  );
}

export async function deleteProductVariant(id: string): Promise<void> {
  const res = await db.from("product_variants").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}

export async function setVariantOptions(variantId: string, optionIds: string[]): Promise<void> {
  const del = await db.from("product_variant_options").delete().eq("variant_id", variantId);
  if (del.error) throw new Error(del.error.message);
  if (optionIds.length === 0) return;
  const rows = optionIds.map((option_id) => ({ variant_id: variantId, option_id }));
  const ins = await db.from("product_variant_options").insert(rows);
  if (ins.error) throw new Error(ins.error.message);
}

/**
 * Remove TODAS as variações, opções e variantes de um produto.
 * Usado quando o lojista converte um produto com variações de volta para "produto único"
 * — evita que o storefront continue exigindo "Selecione todas as variações" em um produto
 * que o admin considera simples.
 */
export async function clearProductVariations(productId: string): Promise<void> {
  // variants → cascata em variant_options
  const dv = await db.from("product_variants").delete().eq("product_id", productId);
  if (dv.error) throw new Error(dv.error.message);
  // variations → cascata em variation_options
  const dvar = await db.from("product_variations").delete().eq("product_id", productId);
  if (dvar.error) throw new Error(dvar.error.message);
}




// ---------- atributos ----------
export async function listProductAttributes(productId: string): Promise<ProductAttribute[]> {
  return unwrap<ProductAttribute[]>(
    await db.from("product_attributes").select("*").eq("product_id", productId).order("sort_order"),
  );
}
