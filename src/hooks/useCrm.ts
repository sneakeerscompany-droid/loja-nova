import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as crm from "@/services/crm.service";

const GROUPS = ["crm", "groups"] as const;
const TAGS = ["crm", "tags"] as const;
const NOTES = ["crm", "notes"] as const;
const MEMBERS = ["crm", "members"] as const;

// Groups
export function useGroups() {
  return useQuery({ queryKey: GROUPS, queryFn: () => crm.listGroups() });
}
export function useCreateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: crm.createGroup,
    onSuccess: () => qc.invalidateQueries({ queryKey: GROUPS }),
  });
}
export function useUpdateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Parameters<typeof crm.updateGroup>[1] }) =>
      crm.updateGroup(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: GROUPS }),
  });
}
export function useDeleteGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crm.deleteGroup(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: GROUPS }),
  });
}

// Members
export function useCustomerGroups(customerId: string | undefined) {
  return useQuery({
    queryKey: [...MEMBERS, "customer", customerId],
    queryFn: () => crm.listCustomerGroups(customerId!),
    enabled: !!customerId,
  });
}
export function useGroupMembers(groupId: string | undefined) {
  return useQuery({
    queryKey: [...MEMBERS, "group", groupId],
    queryFn: () => crm.listGroupMembers(groupId!),
    enabled: !!groupId,
  });
}
export function useAddCustomerToGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ customerId, groupId }: { customerId: string; groupId: string }) =>
      crm.addCustomerToGroup(customerId, groupId),
    onSuccess: () => qc.invalidateQueries({ queryKey: MEMBERS }),
  });
}
export function useRemoveCustomerFromGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ customerId, groupId }: { customerId: string; groupId: string }) =>
      crm.removeCustomerFromGroup(customerId, groupId),
    onSuccess: () => qc.invalidateQueries({ queryKey: MEMBERS }),
  });
}

// Tags
export function useCustomerTags(customerId: string | undefined) {
  return useQuery({
    queryKey: [...TAGS, customerId],
    queryFn: () => crm.listCustomerTags(customerId!),
    enabled: !!customerId,
  });
}
export function useAddCustomerTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ customerId, tag }: { customerId: string; tag: string }) =>
      crm.addCustomerTag(customerId, tag),
    onSuccess: () => qc.invalidateQueries({ queryKey: TAGS }),
  });
}
export function useRemoveCustomerTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crm.removeCustomerTag(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: TAGS }),
  });
}

// Notes
export function useCustomerNotes(customerId: string | undefined) {
  return useQuery({
    queryKey: [...NOTES, customerId],
    queryFn: () => crm.listCustomerNotes(customerId!),
    enabled: !!customerId,
  });
}
export function useAddCustomerNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ customerId, body }: { customerId: string; body: string }) =>
      crm.addCustomerNote(customerId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: NOTES }),
  });
}
export function useDeleteCustomerNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crm.deleteCustomerNote(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: NOTES }),
  });
}
