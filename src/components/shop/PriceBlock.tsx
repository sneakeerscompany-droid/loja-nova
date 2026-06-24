import { formatBRL, discountPercent, installmentPrice } from "@/utils/format";
import { usePaymentSettings } from "@/hooks/useAppSettings";

export function PriceBlock({
  price,
  sale,
  size = "md",
}: {
  price: number;
  sale: number | null;
  size?: "sm" | "md" | "lg";
}) {
  const { data: pay } = usePaymentSettings();
  const final = sale && sale > 0 && sale < price ? sale : price;
  const pct = discountPercent(price, sale);
  const inst = pay?.installments_enabled
    ? installmentPrice(final, pay.max_installments ?? 1)
    : null;

  const finalCls =
    size === "lg" ? "text-3xl font-bold" : size === "sm" ? "text-base font-semibold" : "text-xl font-bold";
  const oldCls = size === "lg" ? "text-base" : "text-xs";

  return (
    <div className="space-y-1">
      {sale && sale < price ? (
        <div className={`flex items-center gap-2 ${oldCls} text-muted-foreground`}>
          <span className="line-through">{formatBRL(price)}</span>
          {pct !== null && (
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-bold"
              style={{ background: "var(--sf-accent, #16a34a)", color: "#fff" }}
            >
              -{pct}%
            </span>
          )}
        </div>
      ) : null}
      <div className={finalCls} style={{ color: "var(--sf-text, inherit)" }}>
        {formatBRL(final)}
      </div>
      {pay?.pix_enabled && size !== "sm" && (
        <div className="text-xs" style={{ color: "var(--sf-accent, #16a34a)" }}>
          ou {formatBRL(final * 0.95)} no PIX (5% off)
        </div>
      )}
      {inst && size !== "sm" && (
        <div className="text-xs text-muted-foreground">
          em até {inst.count}x de {formatBRL(inst.value)}
        </div>
      )}
    </div>
  );
}
