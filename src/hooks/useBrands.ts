import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as brands from "@/services/brands.service";
import type { Brand, BrandInput } from "@/types/brand";

const KEY = ["brands"] as const;

export function useBrands(opts?: { onlyActive?: boolean }) {
  return useQuery({
    queryKey: [...KEY, opts ?? {}],
    queryFn: () => brands.listBrands(opts),
  });
}

export function useBrand(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "id", id],
    queryFn: () => brands.getBrand(id!),
    enabled: !!id,
  });
}

export function useCreateBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: BrandInput) => brands.createBrand(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Brand> }) => brands.updateBrand(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => brands.deleteBrand(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
