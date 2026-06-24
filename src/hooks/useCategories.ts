import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as categories from "@/services/categories.service";
import type { Category, CategoryInput } from "@/types/category";

const KEY = ["categories"] as const;

export function useCategories(opts?: { onlyActive?: boolean }) {
  return useQuery({
    queryKey: [...KEY, opts ?? {}],
    queryFn: () => categories.listCategories(opts),
  });
}

export function useCategory(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "id", id],
    queryFn: () => categories.getCategory(id!),
    enabled: !!id,
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CategoryInput) => categories.createCategory(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Category> }) =>
      categories.updateCategory(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => categories.deleteCategory(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
