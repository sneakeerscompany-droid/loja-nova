import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { useProducts } from "@/hooks/useProducts";
import { ProductGrid } from "@/components/shop/ProductCard";

type Search = { q: string };

export const Route = createFileRoute("/_shop/busca")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    q: typeof s.q === "string" ? s.q : "",
  }),
  head: () => ({
    meta: [
      { title: "Busca" },
      { name: "robots", content: "noindex" },
      { property: "og:url", content: "/busca" },
    ],
    links: [{ rel: "canonical", href: "/busca" }],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const productsQ = useProducts({ onlyActive: true, search: q || undefined, limit: 100 });

  useEffect(() => {
    document.title = q ? `Busca: ${q}` : "Busca";
  }, [q]);

  return (
    <div className="space-y-5 py-2">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Resultados da busca</h1>
        <p className="text-sm text-muted-foreground">
          {q ? <>Termo: <strong>{q}</strong> · {productsQ.data?.length ?? 0} resultado(s)</> : "Digite um termo no campo de busca."}
        </p>
      </header>

      {q && productsQ.isLoading && (
        <div className="text-center text-sm text-muted-foreground">Buscando…</div>
      )}

      {q && !productsQ.isLoading && <ProductGrid items={productsQ.data ?? []} />}
    </div>
  );
}
