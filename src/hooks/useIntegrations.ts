import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as integrations from "@/services/integrations.service";
import type { Integration, IntegrationProvider, ConnectionTestResult } from "@/types/integrations";

const KEY = ["integrations"] as const;

export function useIntegrations() {
  return useQuery({ queryKey: KEY, queryFn: integrations.listIntegrations });
}

export function useIntegration(provider: IntegrationProvider) {
  return useQuery({
    queryKey: [...KEY, provider],
    queryFn: () => integrations.getIntegration(provider),
  });
}

export function useSaveIntegration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ provider, patch }: { provider: IntegrationProvider; patch: Partial<Integration> }) =>
      integrations.saveIntegrationConfig(provider, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useTestIntegration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ provider, result }: { provider: IntegrationProvider; result: ConnectionTestResult }) =>
      integrations.testIntegration(provider, result),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
