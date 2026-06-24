import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  useProductBySlug,
  useProductImages,
  useProductVideos,
  useProductVariations,
  useProductVariants,
  useVariantOptionLinks,
  useProducts,
} from "@/hooks/useProducts";
import * as products from "@/services/products.service";
import { Gallery } from "@/components/shop/Gallery";
import { PriceBlock } from "@/components/shop/PriceBlock";
import { ProductGrid } from "@/components/shop/ProductCard";
import { useCart } from "@/hooks/useCart";
import { resolveMediaUrl } from "@/utils/media";
import type { ProductVariationOption } from "@/types/product_variation";

export const Route = createFileRoute("/_shop/produto/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `Produto — ${params.slug}` },
      { property: "og:title", content: `Produto — ${params.slug}` },
      { property: "og:type", content: "product" },
      { property: "og:url", content: `/produto/${params.slug}` },
    ],
    links: [{ rel: "canonical", href: `/produto/${params.slug}` }],
  }),
  component: ProductPage,
});

function ColorSwatch({ hex, label, selected, disabled, onClick }: {
  hex: string | null; label: string; selected: boolean; disabled: boolean; onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={label}
      className={`inline-flex items-center gap-2 rounded-full border pl-1 pr-3 py-1 text-xs transition ${
        disabled ? "opacity-40 line-through" : "hover:border-foreground"
      } ${selected ? "border-foreground font-semibold ring-2 ring-offset-1" : ""}`}
    >
      <span
        className="h-6 w-6 rounded-full border"
        style={{ background: hex || "#eee" }}
        aria-hidden
      />
      {label}
    </button>
  );
}

function VariationPicker({
  variationName,
  type,
  options,
  selectedId,
  onChange,
  optionAvailable,
}: {
  variationName: string;
  type: string;
  options: ProductVariationOption[];
  selectedId: string | null;
  onChange: (opt: ProductVariationOption) => void;
  optionAvailable: (optId: string) => boolean;
}) {
  const active = options.filter((o) => o.active);
  if (active.length === 0) return null;
  return (
    <div className="space-y-2">
      <div className="text-sm font-semibold">{variationName}</div>
      <div className="flex flex-wrap gap-2">
        {active.map((o) => {
          const isSel = selectedId === o.id;
          const out = !optionAvailable(o.id);
          if (type === "color") {
            return (
              <ColorSwatch
                key={o.id}
                hex={o.color_hex}
                label={o.label}
                selected={isSel}
                disabled={out}
                onClick={() => onChange(o)}
              />
            );
          }
          return (
            <button
              key={o.id}
              type="button"
              disabled={out}
              onClick={() => onChange(o)}
              className={`rounded-md border px-3 py-1.5 text-sm transition min-w-[44px] ${
                out ? "opacity-40 line-through" : "hover:border-foreground"
              } ${isSel ? "font-bold" : ""}`}
              style={
                isSel
                  ? { borderColor: "var(--sf-primary, #111)", background: "var(--sf-primary, #111)", color: "#fff" }
                  : undefined
              }
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ProductPage() {
  const { slug } = Route.useParams();
  const prodQ = useProductBySlug(slug);
  const product = prodQ.data;
  const { addItem } = useCart();

  const imagesQ = useProductImages(product?.id);
  const videosQ = useProductVideos(product?.id);
  const varsQ = useProductVariations(product?.id);
  const variantsQ = useProductVariants(product?.id);
  const linksQ = useVariantOptionLinks(product?.id);
  const attrsQ = useQuery({
    queryKey: ["products", product?.id, "attrs"],
    queryFn: () => products.listProductAttributes(product!.id),
    enabled: !!product?.id,
  });
  const relatedQ = useProducts({
    onlyActive: true,
    categoryId: product?.category_id ?? undefined,
    limit: 10,
  });

  // opções por variação
  const optionsByVariation = useQuery({
    queryKey: ["products", product?.id, "all-options"],
    enabled: !!product?.id && !!varsQ.data && varsQ.data.length > 0,
    queryFn: async () => {
      const result: Record<string, ProductVariationOption[]> = {};
      for (const v of varsQ.data ?? []) {
        result[v.id] = await products.listVariationOptions(v.id);
      }
      return result;
    },
  });

  const [selected, setSelected] = useState<Record<string, ProductVariationOption>>({});
  const [qty, setQty] = useState(1);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setSelected({});
    setQty(1);
    setToast(null);
  }, [product?.id]);

  const related = useMemo(
    () => (relatedQ.data ?? []).filter((p) => p.id !== product?.id).slice(0, 5),
    [relatedQ.data, product?.id],
  );

  const allVariations = varsQ.data ?? [];
  const variants = variantsQ.data ?? [];
  const links = linksQ.data ?? [];
  const hasVariants = variants.length > 0;
  const optionsByVar = optionsByVariation.data ?? {};
  // Ignora variações órfãs (sem opções ativas) — não devem bloquear a compra
  const variations = allVariations.filter(
    (v) => (optionsByVar[v.id] ?? []).some((o) => o.active),
  );
  const selectedOptions = variations.map((v) => selected[v.id]).filter(Boolean) as ProductVariationOption[];
  const allSelected = variations.length > 0 && variations.every((v) => selected[v.id]);

  // Mapa variant_id -> Set(option_ids)
  const variantOptions = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const l of links) {
      if (!map.has(l.variant_id)) map.set(l.variant_id, new Set());
      map.get(l.variant_id)!.add(l.option_id);
    }
    return map;
  }, [links]);

  // Combinação selecionada → encontra variant cujo conjunto bate exatamente
  const matchedVariant = useMemo(() => {
    if (!hasVariants || !allSelected) return null;
    const selIds = new Set(selectedOptions.map((o) => o.id));
    return variants.find((v) => {
      const set = variantOptions.get(v.id);
      if (!set || set.size !== selIds.size) return false;
      for (const id of selIds) if (!set.has(id)) return false;
      return true;
    }) ?? null;
  }, [hasVariants, allSelected, selectedOptions, variants, variantOptions]);

  useEffect(() => {
    if (product) {
      document.title = product.seo_title ?? product.name;
      const desc = product.seo_description ?? product.short_description ?? "";
      const m = document.querySelector('meta[name="description"]');
      if (m && desc) m.setAttribute("content", desc);
    }
  }, [product]);

  if (prodQ.isLoading) return <div className="py-12 text-center text-sm text-muted-foreground">Carregando…</div>;
  if (!product)
    return (
      <div className="space-y-3 py-12 text-center">
        <h1 className="text-xl font-semibold">Produto não encontrado</h1>
        <Link to="/" className="text-sm hover:underline">← voltar ao início</Link>
      </div>
    );



  // Disponibilidade de uma opção, considerando combinações já fixadas em outras variações
  function optionAvailable(variationId: string, optionId: string): boolean {
    if (!hasVariants) {
      // sem combinações: usa estoque da própria opção
      const opt = (optionsByVar[variationId] ?? []).find((o) => o.id === optionId);
      return !opt || opt.stock > 0;
    }
    // outras variações já selecionadas
    const fixed = Object.entries(selected)
      .filter(([vid]) => vid !== variationId)
      .map(([, o]) => o.id);
    // existe pelo menos uma variant ativa com stock>0 que contém esta opção + as fixadas
    return variants.some((v) => {
      if (!v.active || v.stock <= 0) return false;
      const set = variantOptions.get(v.id);
      if (!set || !set.has(optionId)) return false;
      for (const f of fixed) if (!set.has(f)) return false;
      return true;
    });
  }

  const basePrice =
    product.sale_price && product.sale_price > 0 && product.sale_price < product.price
      ? product.sale_price
      : product.price;

  let effectivePrice = basePrice;
  let effectiveStock = product.stock;
  let effectiveSku: string | null = product.sku;
  if (hasVariants) {
    if (matchedVariant) {
      effectivePrice = matchedVariant.price != null
        ? Number(matchedVariant.price)
        : basePrice + Number(matchedVariant.price_delta ?? 0);
      effectiveStock = matchedVariant.stock;
      effectiveSku = matchedVariant.sku ?? product.sku;
    } else {
      // sem combinação ainda; mostra menor preço entre variants
      const prices = variants
        .filter((v) => v.active && v.stock > 0)
        .map((v) => (v.price != null ? Number(v.price) : basePrice + Number(v.price_delta ?? 0)));
      if (prices.length) effectivePrice = Math.min(...prices);
      effectiveStock = variants.reduce((a, v) => a + (v.active ? v.stock : 0), 0);
    }
  } else if (selectedOptions.length) {
    // legado: produto com 1-eixo sem combinações
    effectivePrice = basePrice + Number(selectedOptions[0].price_delta ?? 0);
    effectiveStock = Math.min(...selectedOptions.map((o) => o.stock));
    effectiveSku = selectedOptions[0].sku ?? product.sku;
  }
  const inStock = effectiveStock > 0;

  async function onShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.share) {
      try { await navigator.share({ title: product?.name, url }); } catch {/* ignore */}
    } else {
      await navigator.clipboard.writeText(url);
      setToast({ ok: true, text: "Link copiado!" });
    }
  }

  function onAddToCart() {
    setToast(null);
    if (!product) return;
    if (variations.length && !allSelected) {
      setToast({ ok: false, text: "Selecione todas as variações." });
      return;
    }
    if (hasVariants && !matchedVariant) {
      setToast({ ok: false, text: "Combinação indisponível." });
      return;
    }
    if (effectiveStock < qty) {
      setToast({ ok: false, text: "Estoque insuficiente." });
      return;
    }
    const main = (imagesQ.data ?? []).find((i) => i.is_main) ?? imagesQ.data?.[0];
    const imageUrl = main ? resolveMediaUrl(main.bucket, main.path) : null;
    const variationLabel = selectedOptions.map((o) => o.label).join(" / ") || null;

    addItem(
      {
        productId: product.id,
        variantId: matchedVariant?.id ?? null,
        variationOptionId: !hasVariants ? (selectedOptions[0]?.id ?? null) : null,
        variationLabel,
        slug: product.slug,
        name: product.name,
        sku: effectiveSku,
        imageUrl,
        unitPrice: Number(effectivePrice.toFixed(2)),
        maxStock: effectiveStock,
      },
      qty,
    );
    setToast({ ok: true, text: "Produto adicionado ao carrinho." });
  }

  return (
    <div className="space-y-12 py-2">
      <div className="grid gap-8 md:grid-cols-2">
        <Gallery images={imagesQ.data ?? []} videos={videosQ.data ?? []} productName={product.name} />

        <div className="space-y-5">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold sm:text-3xl">{product.name}</h1>
            {effectiveSku && (
              <p className="text-xs text-muted-foreground">SKU: {effectiveSku}</p>
            )}
          </div>

          <PriceBlock
            price={product.price}
            sale={effectivePrice < product.price ? effectivePrice : product.sale_price}
            size="lg"
          />

          {product.short_description && (
            <p className="text-sm text-muted-foreground">{product.short_description}</p>
          )}

          {variations.map((v) => (
            <VariationPicker
              key={v.id}
              variationName={v.name}
              type={v.type}
              options={optionsByVar[v.id] ?? []}
              selectedId={selected[v.id]?.id ?? null}
              onChange={(opt) => setSelected((prev) => ({ ...prev, [v.id]: opt }))}
              optionAvailable={(optId) => optionAvailable(v.id, optId)}
            />
          ))}

          <div className="flex items-center gap-2 text-sm">
            <span className="h-2 w-2 rounded-full" style={{ background: inStock ? "var(--sf-accent, #16a34a)" : "#dc2626" }} />
            {inStock
              ? hasVariants && !matchedVariant
                ? "Selecione uma combinação"
                : `Em estoque (${effectiveStock})`
              : "Indisponível"}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-md border">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="h-12 w-10 text-base hover:bg-muted disabled:opacity-40"
                disabled={qty <= 1}
                aria-label="Diminuir"
              >
                −
              </button>
              <span className="min-w-10 px-2 text-center text-sm">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(effectiveStock, q + 1))}
                className="h-12 w-10 text-base hover:bg-muted disabled:opacity-40"
                disabled={qty >= effectiveStock}
                aria-label="Aumentar"
              >
                +
              </button>
            </div>
            <button
              type="button"
              disabled={!inStock || (hasVariants && !matchedVariant)}
              onClick={onAddToCart}
              className="h-12 flex-1 rounded-md text-sm font-semibold transition disabled:opacity-50"
              style={{ background: "var(--sf-primary, #111)", color: "#fff" }}
            >
              Adicionar ao carrinho
            </button>
            <button
              type="button"
              onClick={onShare}
              className="h-12 rounded-md border px-4 text-sm font-medium hover:bg-muted"
            >
              Compartilhar
            </button>
          </div>

          {toast && (
            <div
              className={`rounded-md border p-3 text-sm ${
                toast.ok
                  ? "border-green-500/30 bg-green-500/10 text-green-700"
                  : "border-destructive/30 bg-destructive/10 text-destructive"
              }`}
            >
              {toast.text}
              {toast.ok && (
                <>
                  {" "}
                  <Link to="/carrinho" className="underline font-medium">Ver carrinho →</Link>
                </>
              )}
            </div>
          )}

          {product.description && (
            <div className="prose prose-sm max-w-none pt-4">
              <h2 className="text-base font-semibold">Descrição</h2>
              <p className="whitespace-pre-wrap text-sm">{product.description}</p>
            </div>
          )}

          {(attrsQ.data ?? []).length > 0 && (
            <div className="pt-2">
              <h2 className="mb-2 text-base font-semibold">Especificações</h2>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                {attrsQ.data!.map((a) => (
                  <div key={a.id} className="contents">
                    <dt className="text-muted-foreground">{a.name}</dt>
                    <dd>{a.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold sm:text-2xl">Produtos relacionados</h2>
          <ProductGrid items={related} />
        </section>
      )}
    </div>
  );
}
