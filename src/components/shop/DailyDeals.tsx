import { useEffect, useState } from "react";
import { useHomeSettings } from "@/hooks/useHomeSettings";
import { ProductGrid } from "./ProductCard";
import type { Product } from "@/types/product";

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

function useCountdown(durationMinutes: number) {
  const [remaining, setRemaining] = useState(() => durationMinutes * 60);

  useEffect(() => {
    const total = Math.max(60, durationMinutes * 60);
    setRemaining(total);
    const id = setInterval(() => {
      setRemaining((r) => (r <= 1 ? total : r - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [durationMinutes]);

  const h = Math.floor(remaining / 3600);
  const m = Math.floor((remaining % 3600) / 60);
  const s = remaining % 60;
  return { h, m, s };
}

export function DailyDeals({ items }: { items: Product[] }) {
  const { data } = useHomeSettings();
  const deals = data?.daily_deals;
  const { h, m, s } = useCountdown(deals?.duration_minutes ?? 60);

  if (!deals?.active || items.length === 0) return null;

  return (
    <section className="space-y-4">
      {/* Faixa horizontal estilo Zattini */}
      <div
        className="flex items-center justify-between gap-3 rounded-md px-5 py-4 md:px-8 md:py-5"
        style={{ background: deals.bg_color || "#e53935", color: deals.text_color || "#fff" }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2 2M5 3 2 6M19 3l3 3" />
          </svg>
          <h2 className="truncate text-lg font-black uppercase tracking-tight sm:text-xl md:text-2xl">
            {deals.title}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {deals.side_text && (
            <span className="hidden text-sm font-medium opacity-90 md:inline">{deals.side_text}</span>
          )}
          <div className="flex items-center gap-1 font-mono text-sm font-bold sm:text-base">
            <span className="rounded bg-white px-2 py-1 text-black">{pad(h)}</span>
            <span>:</span>
            <span className="rounded bg-white px-2 py-1 text-black">{pad(m)}</span>
            <span>:</span>
            <span className="rounded bg-white px-2 py-1 text-black">{pad(s)}</span>
          </div>
        </div>
      </div>

      <ProductGrid items={items} />
    </section>
  );
}
