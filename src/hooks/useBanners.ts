import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as banners from "@/services/banners.service";
import type { Banner } from "@/types/banner";

const KEY = ["banners"] as const;

export function useBanners(opts?: { activeOnly?: boolean; placement?: string }) {
  return useQuery({
    queryKey: [...KEY, opts ?? {}],
    queryFn: () => banners.listBanners(opts),
  });
}

export function useCreateBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<Banner>) => banners.createBanner(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Banner> }) =>
      banners.updateBanner(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => banners.deleteBanner(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
