import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as products from "@/services/products.service";
import type { Product, ProductInput } from "@/types/product";
import type { ProductImage, ProductVideo } from "@/types/product_media";
import type { ProductVariation, ProductVariationOption, ProductVariant } from "@/types/product_variation";

const KEY = ["products"] as const;

export function useProducts(params: products.ListProductsParams = {}) {
  return useQuery({
    queryKey: [...KEY, params],
    queryFn: () => products.listProducts(params),
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "id", id],
    queryFn: () => products.getProduct(id!),
    enabled: !!id,
  });
}

export function useProductBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "slug", slug],
    queryFn: () => products.getProductBySlug(slug!),
    enabled: !!slug,
  });
}

export function useProductImages(productId: string | undefined) {
  return useQuery({
    queryKey: [...KEY, productId, "images"],
    queryFn: () => products.listProductImages(productId!),
    enabled: !!productId,
  });
}

export function useProductVideos(productId: string | undefined) {
  return useQuery({
    queryKey: [...KEY, productId, "videos"],
    queryFn: () => products.listProductVideos(productId!),
    enabled: !!productId,
  });
}

export function useProductVariations(productId: string | undefined) {
  return useQuery({
    queryKey: [...KEY, productId, "variations"],
    queryFn: () => products.listProductVariations(productId!),
    enabled: !!productId,
  });
}

export function useVariationOptions(variationId: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "variation", variationId, "options"],
    queryFn: () => products.listVariationOptions(variationId!),
    enabled: !!variationId,
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ProductInput) => products.createProduct(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Product> }) =>
      products.updateProduct(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => products.deleteProduct(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDuplicateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => products.duplicateProduct(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

// media
export function useAddProductImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (image: Omit<ProductImage, "id" | "created_at">) => products.addProductImage(image),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, v.product_id, "images"] }),
  });
}
export function useSetMainProductImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, imageId }: { productId: string; imageId: string }) =>
      products.setMainProductImage(productId, imageId),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, v.productId, "images"] }),
  });
}
export function useRemoveProductImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, productId: _p }: { id: string; productId: string }) =>
      products.removeProductImage(id),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, v.productId, "images"] }),
  });
}

export function useAddProductVideo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (video: Omit<ProductVideo, "id" | "created_at">) => products.addProductVideo(video),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, v.product_id, "videos"] }),
  });
}
export function useSetMainProductVideo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, videoId }: { productId: string; videoId: string }) =>
      products.setMainProductVideo(productId, videoId),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, v.productId, "videos"] }),
  });
}
export function useRemoveProductVideo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, productId: _p }: { id: string; productId: string }) =>
      products.removeProductVideo(id),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, v.productId, "videos"] }),
  });
}

// variations
export function useCreateVariation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: products.VariationInput) => products.createVariation(input),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, v.product_id, "variations"] }),
  });
}
export function useUpdateVariation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<ProductVariation> }) =>
      products.updateVariation(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
export function useDeleteVariation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, productId: _p }: { id: string; productId: string }) =>
      products.deleteVariation(id),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, v.productId, "variations"] }),
  });
}
export function useCreateVariationOption() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: products.VariationOptionInput) => products.createVariationOption(input),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, "variation", v.variation_id, "options"] }),
  });
}
export function useUpdateVariationOption() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<ProductVariationOption> }) =>
      products.updateVariationOption(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
export function useDeleteVariationOption() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, variationId: _v }: { id: string; variationId: string }) =>
      products.deleteVariationOption(id),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, "variation", v.variationId, "options"] }),
  });
}

// ---------- combinações (product_variants) ----------
export function useProductVariants(productId: string | undefined) {
  return useQuery({
    queryKey: [...KEY, productId, "variants"],
    queryFn: () => products.listProductVariants(productId!),
    enabled: !!productId,
  });
}
export function useVariantOptionLinks(productId: string | undefined) {
  return useQuery({
    queryKey: [...KEY, productId, "variant-options"],
    queryFn: () => products.listVariantOptionLinks(productId!),
    enabled: !!productId,
  });
}
export function useCreateProductVariant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: products.ProductVariantInput) => products.createProductVariant(input),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, v.product_id, "variants"] }),
  });
}
export function useUpdateProductVariant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; productId: string; patch: Partial<ProductVariant> }) =>
      products.updateProductVariant(id, patch),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, v.productId, "variants"] }),
  });
}
export function useDeleteProductVariant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, productId: _p }: { id: string; productId: string }) =>
      products.deleteProductVariant(id),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, v.productId, "variants"] }),
  });
}
export function useSetVariantOptions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ variantId, optionIds, productId: _p }: { variantId: string; optionIds: string[]; productId: string }) =>
      products.setVariantOptions(variantId, optionIds),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: [...KEY, v.productId, "variant-options"] }),
  });
}

