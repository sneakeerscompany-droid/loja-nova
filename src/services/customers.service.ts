import type { Customer, CustomerAddress } from "@/types/customer";
import { db } from "./_client";
import { unwrap } from "./_helpers";

export async function listCustomers(opts?: { search?: string; limit?: number }): Promise<Customer[]> {
  let q = db.from("customers").select("*").order("created_at", { ascending: false });
  if (opts?.search) q = q.or(`name.ilike.%${opts.search}%,email.ilike.%${opts.search}%`);
  if (opts?.limit) q = q.limit(opts.limit);
  return unwrap<Customer[]>(await q);
}

export async function getCustomer(id: string): Promise<Customer | null> {
  const res = await db.from("customers").select("*").eq("id", id).maybeSingle();
  return res.data ?? null;
}

export async function getCustomerByUserId(userId: string): Promise<Customer | null> {
  const res = await db.from("customers").select("*").eq("user_id", userId).maybeSingle();
  return res.data ?? null;
}

export async function upsertCustomer(input: Partial<Customer>): Promise<Customer> {
  return unwrap<Customer>(await db.from("customers").upsert(input).select().single());
}

export async function listAddresses(customerId: string): Promise<CustomerAddress[]> {
  return unwrap<CustomerAddress[]>(
    await db.from("customer_addresses").select("*").eq("customer_id", customerId).order("is_default", { ascending: false }),
  );
}
export async function addAddress(addr: Omit<CustomerAddress, "id" | "created_at" | "updated_at">): Promise<CustomerAddress> {
  return unwrap<CustomerAddress>(await db.from("customer_addresses").insert(addr).select().single());
}
export async function updateAddress(id: string, patch: Partial<CustomerAddress>): Promise<CustomerAddress> {
  return unwrap<CustomerAddress>(await db.from("customer_addresses").update(patch).eq("id", id).select().single());
}
export async function removeAddress(id: string): Promise<void> {
  const res = await db.from("customer_addresses").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}
