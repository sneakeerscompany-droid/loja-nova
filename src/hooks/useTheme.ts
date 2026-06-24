import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { loadTheme, applyThemeVars, clearThemeVars } from "@/services/theme.service";
import { SETTINGS_KEYS } from "./useAppSettings";

/**
 * Use APENAS dentro de [data-storefront]. Aplica as variáveis CSS do
 * tema configurado no banco. Não afeta o admin.
 */
export function useTheme() {
  const query = useQuery({ queryKey: SETTINGS_KEYS.theme, queryFn: loadTheme });

  useEffect(() => {
    if (query.data) applyThemeVars(query.data);
    return () => clearThemeVars();
  }, [query.data]);

  return query;
}

export function useInvalidateTheme() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: SETTINGS_KEYS.theme });
}
