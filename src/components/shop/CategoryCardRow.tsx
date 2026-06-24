import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { resolveMediaUrl } from "@/utils/media";
import type { Category } from "@/types/category";

function CategoryCard({ category }: { category: Category }) {
  const url = resolveMediaUrl(category.image_bucket, category.image_path);
  const [failed, setFailed] = useState(false);
  return (
    <Link
      to="/categoria/$slug"
      params={{ slug: category.slug }}
      search={{ sort: "recent", page: 1 }}
      className="group relative block w-[160px] shrink-0 overflow-hidden rounded-xl border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:w-auto"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
        {url && !failed ? (
          <img
            src={url}
            alt={category.image_alt ?? category.name}
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            className="grid h-full w-full place-items-center text-2xl font-black"
            style={{ background: "var(--sf-primary, #111)", color: "#fff" }}
          >
            {category.name.charAt(0)}
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3">
          <div className="text-sm font-bold text-white sm:text-base">{category.name}</div>
          <div className="mt-1 inline-block rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-black opacity-90 group-hover:opacity-100">
            Confira →
          </div>
        </div>
      </div>
    </Link>
  );
}

export function CategoryCardRow({ items }: { items: Category[] }) {
  if (!items.length) return null;
  const n = Math.min(items.length, 6);
  // Colunas dinâmicas para nunca deixar coluna vazia
  const lgCols: Record<number, string> = {
    1: "lg:grid-cols-1",
    2: "lg:grid-cols-2",
    3: "lg:grid-cols-3",
    4: "lg:grid-cols-4",
    5: "lg:grid-cols-5",
    6: "lg:grid-cols-6",
  };
  const mdCols: Record<number, string> = {
    1: "md:grid-cols-2",
    2: "md:grid-cols-2",
    3: "md:grid-cols-3",
    4: "md:grid-cols-4",
    5: "md:grid-cols-4",
    6: "md:grid-cols-4",
  };
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:overflow-visible sm:px-0">
      <div
        className={`flex gap-3 sm:grid sm:grid-cols-3 sm:gap-4 ${mdCols[n]} ${lgCols[n]} lg:gap-5`}
      >
        {items.map((c) => (
          <CategoryCard key={c.id} category={c} />
        ))}
      </div>
    </div>
  );
}
