export function formatBRL(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "R$ 0,00";
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function discountPercent(price: number, sale: number | null | undefined): number | null {
  if (!sale || sale <= 0 || sale >= price) return null;
  return Math.round(((price - sale) / price) * 100);
}

export function installmentPrice(total: number, max: number): { count: number; value: number } | null {
  if (!total || max < 2) return null;
  const count = Math.max(1, Math.min(max, 12));
  return { count, value: total / count };
}
