import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { seedDemoStore, clearDemoStore } from "@/lib/demo.functions";

function invalidateAll(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["products"] });
  qc.invalidateQueries({ queryKey: ["categories"] });
  qc.invalidateQueries({ queryKey: ["banners"] });
  qc.invalidateQueries({ queryKey: ["pages"] });
  qc.invalidateQueries({ queryKey: ["brands"] });
}

export function useSeedDemo() {
  const fn = useServerFn(seedDemoStore);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => fn(),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useClearDemo() {
  const fn = useServerFn(clearDemoStore);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => fn(),
    onSuccess: () => invalidateAll(qc),
  });
}
