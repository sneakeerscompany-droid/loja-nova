import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as inventory from "@/services/inventory.service";
import type { InventoryMovementInput } from "@/types/inventory";

const KEY = ["inventory"] as const;

export function useInventory(opts?: { productId?: string; limit?: number }) {
  return useQuery({
    queryKey: [...KEY, "movements", opts ?? {}],
    queryFn: () => inventory.listMovements(opts),
  });
}

export function useStockAlerts(opts?: { unresolvedOnly?: boolean }) {
  return useQuery({
    queryKey: [...KEY, "alerts", opts ?? {}],
    queryFn: () => inventory.listStockAlerts(opts),
  });
}

export function useRecordMovement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: InventoryMovementInput) => inventory.recordMovement(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useResolveStockAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => inventory.resolveStockAlert(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
