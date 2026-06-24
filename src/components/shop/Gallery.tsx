import { useEffect, useMemo, useState } from "react";
import type { ProductImage, ProductVideo } from "@/types/product_media";
import { resolveMediaUrl } from "@/utils/media";

type Slide =
  | { kind: "image"; url: string; alt: string }
  | { kind: "video"; url: string; alt: string };

export function Gallery({
  images,
  videos,
  productName,
}: {
  images: ProductImage[];
  videos: ProductVideo[];
  productName: string;
}) {
  const [failedUrls, setFailedUrls] = useState<Set<string>>(() => new Set());
  const slides = useMemo<Slide[]>(() => {
    const out: Slide[] = [];
    for (const i of images) {
      const url = resolveMediaUrl(i.bucket, i.path);
      if (url && !failedUrls.has(url)) out.push({ kind: "image", url, alt: i.alt_text ?? productName });
    }
    for (const v of videos) {
      const url = resolveMediaUrl(v.bucket, v.path);
      if (url && !failedUrls.has(url)) out.push({ kind: "video", url, alt: v.alt_text ?? productName });
    }
    return out;
  }, [images, videos, productName, failedUrls]);

  const [active, setActive] = useState(0);
  useEffect(() => {
    if (active >= slides.length) setActive(0);
  }, [active, slides.length]);
  const current = slides[active];

  if (!current) {
    return (
      <div className="aspect-square w-full rounded-xl border bg-muted grid place-items-center text-sm text-muted-foreground">
        sem mídia
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-sm sm:max-w-md md:max-w-lg">
      <div className="flex gap-3">
        {slides.length > 1 && (
          <div className="flex flex-col gap-2 overflow-y-auto max-h-[480px] pr-1">
            {slides.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActive(i)}
                className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-md border transition ${
                  i === active ? "ring-2 ring-offset-1" : "opacity-70 hover:opacity-100"
                }`}
                style={i === active ? { borderColor: "var(--sf-primary, #111)" } : undefined}
                aria-label={`Mídia ${i + 1}`}
              >
                {s.kind === "image" ? (
                  <img
                    src={s.url}
                    alt=""
                    className="h-full w-full object-cover"
                    onError={() => setFailedUrls((prev) => new Set(prev).add(s.url))}
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center bg-black text-[10px] text-white">
                    ▶ vídeo
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
        <div className="aspect-square flex-1 overflow-hidden rounded-xl border bg-muted">
          {current.kind === "image" ? (
            <img
              src={current.url}
              alt={current.alt}
              className="h-full w-full object-cover"
              onError={() => setFailedUrls((prev) => new Set(prev).add(current.url))}
            />
          ) : (
            <video
              src={current.url}
              controls
              className="h-full w-full object-cover"
              onError={() => setFailedUrls((prev) => new Set(prev).add(current.url))}
            />
          )}
        </div>
      </div>
    </div>
  );
}

