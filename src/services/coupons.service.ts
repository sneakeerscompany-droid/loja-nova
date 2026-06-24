import type { Coupon, CouponValidation } from "@/types/coupon";
import { db } from "./_client";
import { unwrap } from "./_helpers";

export async function listCoupons(): Promise<Coupon[]> {
  return unwrap<Coupon[]>(await db.from("coupons").select("*").order("created_at", { ascending: false }));
}

export async function getCoupon(id: string): Promise<Coupon | null> {
  const res = await db.from("coupons").select("*").eq("id", id).maybeSingle();
  return res.data ?? null;
}

export async function createCoupon(input: Partial<Coupon> & { code: string; type: Coupon["type"]; value: number }): Promise<Coupon> {
  return unwrap<Coupon>(await db.from("coupons").insert(input).select().single());
}

export async function updateCoupon(id: string, patch: Partial<Coupon>): Promise<Coupon> {
  return unwrap<Coupon>(await db.from("coupons").update(patch).eq("id", id).select().single());
}

export async function deleteCoupon(id: string): Promise<void> {
  const res = await db.from("coupons").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}

/** Validação pública via função SECURITY DEFINER (não expõe a tabela). */
export async function validateCoupon(code: string, orderValue = 0): Promise<CouponValidation | null> {
  const res = await db.rpc("validate_coupon", { _code: code, _order_value: orderValue });
  if (res.error) throw new Error(res.error.message);
  const row = Array.isArray(res.data) ? res.data[0] : res.data;
  return (row as CouponValidation) ?? null;
}
