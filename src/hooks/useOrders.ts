import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as orders from "@/services/orders.service";
import type { OrderStatus } from "@/types/order";

const KEY = ["orders"] as const;

export function useOrders(params: orders.ListOrdersParams = {}) {
  return useQuery({
    queryKey: [...KEY, params],
    queryFn: () => orders.listOrders(params),
  });
}

export function useOrder(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "id", id],
    queryFn: () => orders.getOrder(id!),
    enabled: !!id,
  });
}

export function useOrderItems(orderId: string | undefined) {
  return useQuery({
    queryKey: [...KEY, orderId, "items"],
    queryFn: () => orders.listOrderItems(orderId!),
    enabled: !!orderId,
  });
}

export function useOrderHistory(orderId: string | undefined) {
  return useQuery({
    queryKey: [...KEY, orderId, "history"],
    queryFn: () => orders.listOrderHistory(orderId!),
    enabled: !!orderId,
  });
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      orders.updateOrderStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
