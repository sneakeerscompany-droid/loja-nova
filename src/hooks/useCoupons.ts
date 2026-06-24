import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as coupons from "@/services/coupons.service";
import type { Coupon } from "@/types/coupon";

const KEY = ["coupons"] as const;

export function useCoupons() {
  return useQuery({ queryKey: KEY, queryFn: coupons.listCoupons });
}

export function useCreateCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<Coupon> & { code: string; type: Coupon["type"]; value: number }) =>
      coupons.createCoupon(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Coupon> }) =>
      coupons.updateCoupon(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => coupons.deleteCoupon(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useValidateCoupon() {
  return useMutation({
    mutationFn: ({ code, orderValue }: { code: string; orderValue?: number }) =>
      coupons.validateCoupon(code, orderValue ?? 0),
  });
}
