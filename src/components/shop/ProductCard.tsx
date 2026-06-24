import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import * as products from "@/services/products.service";
import { resolveMediaUrl } from "@/utils/media";
import { useHomeSettings } from "@/hooks/useHomeSettings";
import { usePaymentSettings } from "@/hooks/useAppSettings";
import { formatBRL, discountPercent, installmentPrice } from "@/utils/format";
import type { Product } from "@/types/product";

function Stars({ color }: { color: string }) {
  return (
    <div className="flex items-center gap-0.5" aria-hidden>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} width="12" height="12" viewBox="0 0 24 24" fill={color} stroke={color} strokeWidth="1">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
      <span className="ml-1 text-[10px] text-neutral-500">(0)</span>
    </div>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { data: home } = useHomeSettings();
  const { data: pay } = usePaymentSettings();
  const cfg = home?.product_card;

  const { data: images } = useQuery({
    queryKey: ["products", product.id, "images"],
    queryFn: () => products.listProductImages(product.id),
    staleTime: 60_000,
  });
  const sorted = images ?? [];
  const main = sorted.find((i) => i.is_main) ?? sorted[0];
  const second = sorted.find((i) => i.id !== main?.id);
  const url = main ? resolveMediaUrl(main.bucket, main.path) : null;
  const url2 = second ? resolveMediaUrl(second.bucket, second.path) : null;

  const [fav, setFav] = useState(false);
  const [failedMain, setFailedMain] = useState(false);
  const [failedSecond, setFailedSecond] = useState(false);
  const pct = discountPercent(product.price, product.sale_price);
  const onSale = product.sale_price && product.sale_price < product.price;
  const final = onSale ? (product.sale_price as number) : product.price;
  const inst = pay?.installments_enabled ? installmentPrice(final, pay.max_installments ?? 1) : null;
  const showPix = (cfg?.show_pix ?? true) && pay?.pix_enabled;
  const showInst = (cfg?.show_installments ?? true) && inst;
  const showStars = cfg?.show_stars ?? true;

  return (
    <Link
      to="/produto/$slug"
      params={{ slug: product.slug }}
      className="group relative block overflow-hidden border border-neutral-200 bg-white transition-shadow duration-200 hover:shadow-xl"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-neutral-50">
        {url && !failedMain ? (
          <img
            src={url}
            alt={main?.alt_text ?? product.name}
            loading="lazy"
            onError={() => setFailedMain(true)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
              url2 && !failedSecond ? "group-hover:opacity-0" : ""
            }`}
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-xs text-neutral-400">
            sem imagem
          </div>
        )}
        {url2 && !failedSecond && (
          <img
            src={url2}
            alt={second?.alt_text ?? product.name}
            loading="lazy"
            onError={() => setFailedSecond(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
        )}

        {/* NOVO badge */}
        {product.new_product && (
          <span
            className="absolute left-2 top-2 z-10 rounded-md px-2 py-0.5 text-[10px] font-bold shadow"
            style={{ background: "var(--sf-primary, #111)", color: "#fff" }}
          >
            NOVO
          </span>
        )}

        {/* Wishlist heart */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setFav((v) => !v);
          }}
          aria-label="Favoritar"
          className="absolute right-2 top-2 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-neutral-700 shadow transition-colors hover:bg-white"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill={fav ? "#dc2626" : "none"} stroke={fav ? "#dc2626" : "currentColor"} strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
      </div>

      {/* Faixa de desconto cheia abaixo da imagem (estilo Zattini) */}
      {onSale && pct !== null && (
        <div
          className="py-1.5 text-center text-xs font-bold uppercase tracking-wide"
          style={{
            background: cfg?.discount_bg_color ?? "#22c55e",
            color: cfg?.discount_text_color ?? "#fff",
          }}
        >
          -{pct}% DE DESCONTO
        </div>
      )}

      <div className="space-y-1 p-3">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-[13px] font-medium leading-snug text-neutral-800">
          {product.name}
        </h3>
        {showStars && <Stars color={cfg?.star_color ?? "#facc15"} />}
        {onSale && (
          <div className="text-xs text-neutral-400 line-through">{formatBRL(product.price)}</div>
        )}
        <div
          className="text-lg font-bold leading-tight"
          style={{ color: cfg?.price_color ?? "#111" }}
        >
          {formatBRL(final)}
          {showPix && (
            <span className="ml-1 text-xs font-semibold" style={{ color: cfg?.pix_color ?? "#16a34a" }}>
              no PIX
            </span>
          )}
        </div>
        {showInst && (
          <div className="text-[11px] text-neutral-500">
            ou {inst!.count}x de {formatBRL(inst!.value)} sem juros
          </div>
        )}
      </div>
    </Link>
  );
}

export function ProductGrid({ items }: { items: Product[] }) {
  if (!items.length) {
    return (
      <div className="rounded-md border bg-neutral-50 p-8 text-center text-sm text-neutral-500">
        Nenhum produto encontrado.
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
      {items.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

