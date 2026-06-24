import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as svc from "@/services/order_payments.service";

const KEY = ["orders"] as const;

export function useOrderPayments(orderId: string | undefined) {
  return useQuery({
    queryKey: [...KEY, orderId, "payments"],
    queryFn: () => svc.listOrderPayments(orderId!),
    enabled: !!orderId,
  });
}

export function useOrderShipments(orderId: string | undefined) {
  return useQuery({
    queryKey: [...KEY, orderId, "shipments"],
    queryFn: () => svc.listOrderShipments(orderId!),
    enabled: !!orderId,
  });
}

export function useUpdateOrderNotes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: string }) =>
      svc.updateOrderNotes(id, notes),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateShipmentTracking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ shipmentId, tracking_code, status }: { shipmentId: string; tracking_code: string; status?: string }) =>
      svc.updateShipmentTracking(shipmentId, tracking_code, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useCreateManualShipment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, tracking_code }: { orderId: string; tracking_code: string }) =>
      svc.createManualShipment(orderId, tracking_code),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
