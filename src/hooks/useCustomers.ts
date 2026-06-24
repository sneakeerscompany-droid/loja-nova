import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as customers from "@/services/customers.service";
import type { Customer } from "@/types/customer";

const KEY = ["customers"] as const;

export function useCustomers(opts?: { search?: string; limit?: number }) {
  return useQuery({
    queryKey: [...KEY, opts ?? {}],
    queryFn: () => customers.listCustomers(opts),
  });
}

export function useCustomer(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "id", id],
    queryFn: () => customers.getCustomer(id!),
    enabled: !!id,
  });
}

export function useCustomerAddresses(customerId: string | undefined) {
  return useQuery({
    queryKey: [...KEY, customerId, "addresses"],
    queryFn: () => customers.listAddresses(customerId!),
    enabled: !!customerId,
  });
}

export function useUpsertCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<Customer>) => customers.upsertCustomer(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
