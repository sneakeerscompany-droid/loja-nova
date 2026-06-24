import { useCartStore, computeTotals } from "@/store/cart.store";
import { validateCoupon } from "@/services/coupons.service";

export function useCart() {
  const items = useCartStore((s) => s.items);
  const coupon = useCartStore((s) => s.coupon);
  const addItem = useCartStore((s) => s.addItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const clear = useCartStore((s) => s.clear);
  const setCoupon = useCartStore((s) => s.setCoupon);

  const totals = computeTotals(items, coupon);

  async function applyCoupon(code: string): Promise<{ ok: boolean; message: string }> {
    if (!code.trim()) {
      setCoupon(null);
      return { ok: true, message: "Cupom removido" };
    }
    try {
      const res = await validateCoupon(code.trim().toUpperCase(), totals.subtotal);
      if (!res || !res.valid || !res.type) {
        setCoupon(null);
        return { ok: false, message: res?.reason ?? "Cupom inválido" };
      }
      setCoupon({ code: res.code, type: res.type, value: Number(res.value) });
      return { ok: true, message: "Cupom aplicado" };
    } catch (err) {
      setCoupon(null);
      return { ok: false, message: err instanceof Error ? err.message : "Erro ao validar cupom" };
    }
  }

  return {
    items,
    coupon,
    totals,
    addItem,
    removeItem,
    setQuantity,
    clear,
    applyCoupon,
    setCoupon,
  };
}
