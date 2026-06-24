import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as pages from "@/services/pages.service";
import type { Page } from "@/types/page";

const KEY = ["pages"] as const;

export function usePages(opts?: { publishedOnly?: boolean }) {
  return useQuery({
    queryKey: [...KEY, opts ?? {}],
    queryFn: () => pages.listPages(opts),
  });
}

export function usePageBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "slug", slug],
    queryFn: () => pages.getPageBySlug(slug!),
    enabled: !!slug,
  });
}

export function useCreatePage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<Page> & { title: string; slug: string }) => pages.createPage(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdatePage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Page> }) => pages.updatePage(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeletePage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => pages.deletePage(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
