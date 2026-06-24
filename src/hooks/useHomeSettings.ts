import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as svc from "@/services/home-settings.service";
import type { HomeSettingsPatch } from "@/types/home";

export const HOME_SETTINGS_KEY = ["settings", "home"] as const;

export function useHomeSettings() {
  return useQuery({
    queryKey: HOME_SETTINGS_KEY,
    queryFn: svc.getHomeSettings,
    staleTime: 60_000,
  });
}

export function useUpdateHomeSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: HomeSettingsPatch) => svc.updateHomeSettings(patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: HOME_SETTINGS_KEY }),
  });
}
