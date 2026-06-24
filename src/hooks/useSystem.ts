import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as system from "@/services/system.service";

const KEY = ["system"] as const;

export function useFeatureFlags() {
  return useQuery({ queryKey: [...KEY, "flags"], queryFn: system.listFeatureFlags });
}

export function useSetFeatureFlag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) =>
      system.setFeatureFlag(key, enabled),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, "flags"] }),
  });
}

export function useWebhookLogs(limit?: number) {
  return useQuery({
    queryKey: [...KEY, "webhooks", limit ?? 50],
    queryFn: () => system.listWebhookLogs(limit),
  });
}

export function useSystemErrors(limit?: number) {
  return useQuery({
    queryKey: [...KEY, "errors", limit ?? 50],
    queryFn: () => system.listSystemErrors(limit),
  });
}

export function useAuditLogs(opts?: { tableName?: string; limit?: number }) {
  return useQuery({
    queryKey: [...KEY, "audit", opts ?? {}],
    queryFn: () => system.listAuditLogs(opts),
  });
}

export function useClaimFirstAdmin() {
  return useMutation({ mutationFn: () => system.claimFirstAdmin() });
}

/** Agrupador. */
export function useSystem() {
  return {
    flags: useFeatureFlags(),
    webhooks: useWebhookLogs(),
    errors: useSystemErrors(),
    audit: useAuditLogs(),
  };
}
