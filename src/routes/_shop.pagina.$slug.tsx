import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import * as pagesSvc from "@/services/pages.service";
import { resolveMediaUrl } from "@/utils/media";

export const Route = createFileRoute("/_shop/pagina/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `Página — ${params.slug}` },
      { property: "og:url", content: `/pagina/${params.slug}` },
    ],
    links: [{ rel: "canonical", href: `/pagina/${params.slug}` }],
  }),
  component: PagePage,
});

function PagePage() {
  const { slug } = Route.useParams();
  const pageQ = useQuery({
    queryKey: ["pages", "slug", slug],
    queryFn: () => pagesSvc.getPageBySlug(slug),
  });
  const page = pageQ.data;

  useEffect(() => {
    if (!page) return;
    document.title = page.seo_title ?? page.title;
    if (page.seo_description) {
      const m = document.querySelector('meta[name="description"]');
      if (m) m.setAttribute("content", page.seo_description);
    }
  }, [page]);

  if (pageQ.isLoading) return <div className="py-12 text-center text-sm text-muted-foreground">Carregando…</div>;
  if (!page || !page.published)
    return (
      <div className="space-y-3 py-12 text-center">
        <h1 className="text-xl font-semibold">Página não encontrada</h1>
        <Link to="/" className="text-sm hover:underline">← voltar ao início</Link>
      </div>
    );

  const og = resolveMediaUrl(page.og_bucket, page.og_path);

  return (
    <article className="mx-auto max-w-3xl space-y-6 py-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">{page.title}</h1>
      </header>
      {og && <img src={og} alt={page.og_alt ?? page.title} className="w-full rounded-xl border" />}
      {page.content && (
        <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm leading-relaxed">
          {page.content}
        </div>
      )}
    </article>
  );
}
