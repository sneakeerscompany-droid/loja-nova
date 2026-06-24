import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { resolveMediaUrl } from "@/utils/media";
import type { Category } from "@/types/category";

export function CategoryCircle({ category }: { category: Category }) {
  const url = resolveMediaUrl(category.image_bucket, category.image_path);
  const [failed, setFailed] = useState(false);
  return (
    <Link
      to="/categoria/$slug"
      params={{ slug: category.slug }}
      search={{ sort: "recent", page: 1 }}
      className="group flex w-[88px] shrink-0 flex-col items-center gap-2 sm:w-auto"
    >
      <div
        className="aspect-square w-[88px] overflow-hidden rounded-full border bg-muted shadow-sm ring-1 ring-black/5 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md sm:w-full"
        style={{ borderColor: "color-mix(in oklab, var(--sf-primary, #111) 15%, transparent)" }}
      >
        {url && !failed ? (
          <img
            src={url}
            alt={category.image_alt ?? category.name}
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div
            className="grid h-full w-full place-items-center text-lg font-bold"
            style={{ background: "var(--sf-primary, #111)", color: "#fff" }}
          >
            {category.name.charAt(0)}
          </div>
        )}
      </div>
      <span className="line-clamp-2 text-center text-xs font-medium leading-tight sm:text-sm">
        {category.name}
      </span>
    </Link>
  );
}

export function CategoryCircleRow({ items }: { items: Category[] }) {
  if (!items.length) return null;
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:overflow-visible sm:px-0">
      <div className="flex gap-4 sm:grid sm:grid-cols-4 sm:gap-6 md:grid-cols-5 lg:grid-cols-6">
        {items.map((c) => (
          <CategoryCircle key={c.id} category={c} />
        ))}
      </div>
    </div>
  );
}
