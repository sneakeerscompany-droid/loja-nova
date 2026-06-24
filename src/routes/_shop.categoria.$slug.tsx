import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import * as categoriesSvc from "@/services/categories.service";
import { useProducts } from "@/hooks/useProducts";
import { ProductGrid } from "@/components/shop/ProductCard";

type Search = { sort: "recent" | "price_asc" | "price_desc" | "name"; page: number };

export const Route = createFileRoute("/_shop/categoria/$slug")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    sort: (["recent", "price_asc", "price_desc", "name"].includes(String(s.sort))
      ? (s.sort as Search["sort"])
      : "recent"),
    page: Math.max(1, Number(s.page) || 1),
  }),
  head: ({ params }) => ({
    meta: [
      { title: `Categoria — ${params.slug}` },
      { property: "og:title", content: `Categoria — ${params.slug}` },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `/categoria/${params.slug}` },
    ],
    links: [{ rel: "canonical", href: `/categoria/${params.slug}` }],
  }),
  component: CategoryPage,
});

const PAGE_SIZE = 20;

function CategoryPage() {
  const { slug } = Route.useParams();
  const { sort, page } = Route.useSearch();
  const navigate = useNavigate();

  const catQ = useQuery({
    queryKey: ["categories", "slug", slug],
    queryFn: () => categoriesSvc.getCategoryBySlug(slug),
  });

  const productsQ = useProducts({
    onlyActive: true,
    categoryId: catQ.data?.id ?? undefined,
    limit: 200, // ordenamos/paginamos client-side aqui
  });

  const all = productsQ.data ?? [];
  const sorted = useMemo(() => {
    const list = [...all];
    if (sort === "price_asc") list.sort((a, b) => (a.sale_price ?? a.price) - (b.sale_price ?? b.price));
    else if (sort === "price_desc") list.sort((a, b) => (b.sale_price ?? b.price) - (a.sale_price ?? a.price));
    else if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [all, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const slice = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    if (catQ.data) document.title = catQ.data.name;
  }, [catQ.data]);

  if (catQ.isLoading) return <div className="py-12 text-center text-sm text-muted-foreground">Carregando…</div>;
  if (!catQ.data)
    return (
      <div className="space-y-3 py-12 text-center">
        <h1 className="text-xl font-semibold">Categoria não encontrada</h1>
        <Link to="/" className="text-sm hover:underline">← voltar ao início</Link>
      </div>
    );

  return (
    <div className="space-y-6 py-2">
      <header className="space-y-2">
        <nav className="text-xs text-muted-foreground">
          <Link to="/" className="hover:underline">Início</Link> / <span>{catQ.data.name}</span>
        </nav>
        <h1 className="text-2xl font-bold sm:text-3xl">{catQ.data.name}</h1>
        {catQ.data.description && (
          <p className="max-w-3xl text-sm text-muted-foreground">{catQ.data.description}</p>
        )}
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-y py-3">
        <span className="text-sm text-muted-foreground">{sorted.length} produto(s)</span>
        <label className="flex items-center gap-2 text-sm">
          Ordenar:
          <select
            value={sort}
            onChange={(e) =>
              navigate({
                to: "/categoria/$slug",
                params: { slug },
                search: { sort: e.target.value as Search["sort"], page: 1 },
              })
            }
            className="h-9 rounded-md border bg-background px-2 text-sm"
          >
            <option value="recent">Mais recentes</option>
            <option value="price_asc">Menor preço</option>
            <option value="price_desc">Maior preço</option>
            <option value="name">Nome (A-Z)</option>
          </select>
        </label>
      </div>

      <ProductGrid items={slice} />

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              to="/categoria/$slug"
              params={{ slug }}
              search={{ sort, page: p }}
              className={`grid h-9 w-9 place-items-center rounded-md border text-sm ${
                p === page ? "font-bold" : ""
              }`}
              style={p === page ? { background: "var(--sf-primary, #111)", color: "#fff" } : undefined}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
