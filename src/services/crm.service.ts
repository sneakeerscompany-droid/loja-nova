import type {
  CustomerGroup,
  CustomerGroupMember,
  CustomerNote,
  CustomerTag,
} from "@/types/crm";
import { db } from "./_client";
import { unwrap } from "./_helpers";

// ---------- Groups ----------
export async function listGroups(): Promise<CustomerGroup[]> {
  return unwrap<CustomerGroup[]>(
    await db.from("customer_groups").select("*").order("sort_order"),
  );
}

export async function createGroup(input: {
  slug: string;
  name: string;
  description?: string | null;
  color?: string | null;
  sort_order?: number;
}): Promise<CustomerGroup> {
  return unwrap<CustomerGroup>(
    await db.from("customer_groups").insert(input).select().single(),
  );
}

export async function updateGroup(
  id: string,
  patch: Partial<CustomerGroup>,
): Promise<CustomerGroup> {
  return unwrap<CustomerGroup>(
    await db.from("customer_groups").update(patch).eq("id", id).select().single(),
  );
}

export async function deleteGroup(id: string): Promise<void> {
  const res = await db.from("customer_groups").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}

// ---------- Group members ----------
export async function listGroupMembers(groupId: string): Promise<CustomerGroupMember[]> {
  return unwrap<CustomerGroupMember[]>(
    await db.from("customer_group_members").select("*").eq("group_id", groupId),
  );
}

export async function listCustomerGroups(customerId: string): Promise<CustomerGroupMember[]> {
  return unwrap<CustomerGroupMember[]>(
    await db.from("customer_group_members").select("*").eq("customer_id", customerId),
  );
}

export async function addCustomerToGroup(
  customerId: string,
  groupId: string,
): Promise<void> {
  const res = await db
    .from("customer_group_members")
    .insert({ customer_id: customerId, group_id: groupId });
  if (res.error) throw new Error(res.error.message);
}

export async function removeCustomerFromGroup(
  customerId: string,
  groupId: string,
): Promise<void> {
  const res = await db
    .from("customer_group_members")
    .delete()
    .eq("customer_id", customerId)
    .eq("group_id", groupId);
  if (res.error) throw new Error(res.error.message);
}

// ---------- Tags ----------
export async function listCustomerTags(customerId: string): Promise<CustomerTag[]> {
  return unwrap<CustomerTag[]>(
    await db
      .from("customer_tags")
      .select("*")
      .eq("customer_id", customerId)
      .order("created_at"),
  );
}

export async function addCustomerTag(
  customerId: string,
  tag: string,
): Promise<CustomerTag> {
  return unwrap<CustomerTag>(
    await db
      .from("customer_tags")
      .insert({ customer_id: customerId, tag })
      .select()
      .single(),
  );
}

export async function removeCustomerTag(id: string): Promise<void> {
  const res = await db.from("customer_tags").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}

// ---------- Notes ----------
export async function listCustomerNotes(customerId: string): Promise<CustomerNote[]> {
  return unwrap<CustomerNote[]>(
    await db
      .from("customer_notes")
      .select("*")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false }),
  );
}

export async function addCustomerNote(
  customerId: string,
  body: string,
): Promise<CustomerNote> {
  return unwrap<CustomerNote>(
    await db
      .from("customer_notes")
      .insert({ customer_id: customerId, body })
      .select()
      .single(),
  );
}

export async function deleteCustomerNote(id: string): Promise<void> {
  const res = await db.from("customer_notes").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}
