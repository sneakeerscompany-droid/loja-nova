import { createFileRoute, Link } from "@tanstack/react-router";
import { useProducts } from "@/hooks/useProducts";
import { useCategories } from "@/hooks/useCategories";
import { useSeoSettings, useStoreSettings } from "@/hooks/useAppSettings";
import { BannerCarousel } from "@/components/shop/BannerCarousel";
import { ProductGrid } from "@/components/shop/ProductCard";
import { CategoryCardRow } from "@/components/shop/CategoryCardRow";
import { PromoStrips } from "@/components/shop/PromoStrips";
import { DailyDeals } from "@/components/shop/DailyDeals";
import { useEffect } from "react";

export const Route = createFileRoute("/_shop/")({
  head: () => ({
    meta: [
      { title: "Loja" },
      {
        name: "description",
        content: "Confira nossos produtos em destaque, lançamentos e promoções.",
      },
      { property: "og:title", content: "Loja" },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: HomePage,
});

function SectionTitle({
  title,
  subtitle,
  href,
}: {
  title: string;
  subtitle?: string;
  href?: { to: string };
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-3 border-b border-neutral-200 pb-3">
      <div className="min-w-0">
        <h2 className="text-lg font-black uppercase tracking-tight text-neutral-900 sm:text-xl md:text-2xl">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-neutral-500 sm:text-sm">{subtitle}</p>
        )}
      </div>
      {href && (
        <Link
          to={href.to}
          className="shrink-0 text-sm font-semibold text-neutral-700 hover:underline"
        >
          ver todos →
        </Link>
      )}
    </div>
  );
}

function TrustBadges() {
  const items = [
    { title: "Compra segura", desc: "Pagamento criptografado" },
    { title: "Envio rápido", desc: "Calculado pelo CEP" },
    { title: "Atendimento WhatsApp", desc: "Tire suas dúvidas" },
    { title: "Troca facilitada", desc: "Até 7 dias" },
  ];
  return (
    <section className="rounded-md border border-neutral-200 bg-white p-5 sm:p-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
        {items.map((i) => (
          <div key={i.title} className="text-center sm:text-left">
            <div className="text-sm font-semibold sm:text-base">{i.title}</div>
            <div className="mt-0.5 text-xs text-neutral-500">{i.desc}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function HomePage() {
  const { data: seo } = useSeoSettings();
  const { data: store } = useStoreSettings();
  const featured = useProducts({ onlyActive: true, limit: 20 });
  const all = useProducts({ onlyActive: true, limit: 50 });
  const { data: cats = [] } = useCategories({ onlyActive: true });

  useEffect(() => {
    const title = seo?.meta_title ?? store?.store_name ?? "Loja";
    document.title = title;
    if (seo?.meta_description) {
      const m = document.querySelector('meta[name="description"]');
      if (m) m.setAttribute("content", seo.meta_description);
    }
  }, [seo, store]);

  const featuredList = (featured.data ?? []).filter((p) => p.featured);
  const newList = (all.data ?? []).filter((p) => p.new_product);
  const promoList = (all.data ?? []).filter((p) => p.sale_price && p.sale_price < p.price);
  const bestSellers = (all.data ?? []).slice(0, 10);

  return (
    <div className="space-y-10 md:space-y-14">
      {/* Hero */}
      <BannerCarousel placement="home" rounded />

      {/* Faixas promocionais */}
      <PromoStrips />

      {/* Categorias marketplace */}
      {cats.length > 0 && (
        <section>
          <SectionTitle title="Categorias em destaque" subtitle="Explore nossos departamentos" />
          <CategoryCardRow items={cats.slice(0, 6)} />
        </section>
      )}

      {/* Ofertas do dia */}
      {promoList.length > 0 && <DailyDeals items={promoList.slice(0, 5)} />}

      {/* Promoções gerais */}
      {promoList.length > 0 && (
        <section>
          <SectionTitle title="Promoções" subtitle="Aproveite antes que acabe" />
          <ProductGrid items={promoList.slice(0, 10)} />
        </section>
      )}

      {/* Banner intermediário */}
      <BannerCarousel placement="home-middle" rounded />

      {/* Destaques */}
      {featuredList.length > 0 && (
        <section>
          <SectionTitle title="Em destaque" />
          <ProductGrid items={featuredList.slice(0, 10)} />
        </section>
      )}

      {/* Novidades */}
      {newList.length > 0 && (
        <section>
          <SectionTitle title="Novidades" subtitle="Acabaram de chegar" />
          <ProductGrid items={newList.slice(0, 10)} />
        </section>
      )}

      {/* Mais vendidos */}
      {bestSellers.length > 0 && (
        <section>
          <SectionTitle title="Mais vendidos" subtitle="O que está bombando" />
          <ProductGrid items={bestSellers} />
        </section>
      )}

      <TrustBadges />

      {featured.isLoading && (
        <div className="text-center text-sm text-neutral-500">Carregando…</div>
      )}

      {!featured.isLoading &&
        !bestSellers.length &&
        !featuredList.length &&
        !newList.length &&
        !promoList.length && (
          <div className="rounded-md border border-neutral-200 bg-neutral-50 p-10 text-center text-sm text-neutral-500">
            Nenhum produto cadastrado ainda. Acesse o admin → <strong>Sistema</strong> e clique em
            <em> "Popular loja de demonstração"</em> para ver a loja preenchida.
          </div>
        )}
    </div>
  );
}
