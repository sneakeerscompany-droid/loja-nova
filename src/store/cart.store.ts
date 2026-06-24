import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  /** Chave única = productId + variantId + variationOptionId. */
  key: string;
  productId: string;
  variantId: string | null;
  variationOptionId: string | null;
  variationLabel: string | null;
  slug: string;
  name: string;
  sku: string | null;
  imageUrl: string | null;
  unitPrice: number;
  maxStock: number;
  quantity: number;
}

export interface CartCoupon {
  code: string;
  type: "percent" | "fixed" | "free_shipping";
  value: number;
}

interface CartState {
  items: CartItem[];
  coupon: CartCoupon | null;

  addItem: (item: Omit<CartItem, "key" | "quantity">, qty?: number) => void;
  removeItem: (key: string) => void;
  setQuantity: (key: string, qty: number) => void;
  clear: () => void;
  setCoupon: (c: CartCoupon | null) => void;
}

function itemKey(productId: string, variantId: string | null, variationOptionId: string | null): string {
  return `${productId}::${variantId ?? "_"}::${variationOptionId ?? "_"}`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      coupon: null,

      addItem: (input, qty = 1) =>
        set((s) => {
          const key = itemKey(input.productId, input.variantId, input.variationOptionId);
          const existing = s.items.find((i) => i.key === key);
          if (existing) {
            const next = Math.min(existing.maxStock, existing.quantity + qty);
            return {
              items: s.items.map((i) => (i.key === key ? { ...i, quantity: next } : i)),
            };
          }
          const newItem: CartItem = {
            ...input,
            key,
            quantity: Math.min(input.maxStock, Math.max(1, qty)),
          };
          return { items: [...s.items, newItem] };
        }),

      removeItem: (key) => set((s) => ({ items: s.items.filter((i) => i.key !== key) })),

      setQuantity: (key, qty) =>
        set((s) => ({
          items: s.items.map((i) =>
            i.key === key ? { ...i, quantity: Math.max(1, Math.min(i.maxStock, qty)) } : i,
          ),
        })),

      clear: () => set({ items: [], coupon: null }),
      setCoupon: (c) => set({ coupon: c }),
    }),
    { name: "shop-cart-v2" },
  ),
);

/** Cálculos derivados (não memoizar dentro do store para evitar loops). */
export function computeTotals(items: CartItem[], coupon: CartCoupon | null) {
  const subtotal = items.reduce((acc, i) => acc + i.unitPrice * i.quantity, 0);
  let discount = 0;
  if (coupon) {
    if (coupon.type === "percent") discount = subtotal * (coupon.value / 100);
    else if (coupon.type === "fixed") discount = Math.min(subtotal, coupon.value);
  }
  const total = Math.max(0, subtotal - discount);
  const itemCount = items.reduce((acc, i) => acc + i.quantity, 0);
  return { subtotal, discount, total, itemCount };
}
