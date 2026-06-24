import { useEffect, useState } from "react";
import { useBanners } from "@/hooks/useBanners";
import { resolveMediaUrl } from "@/utils/media";

function pickUrl(
  b: ReturnType<typeof useBanners>["data"] extends (infer T)[] | undefined ? T : never,
  isMobile: boolean,
) {
  if (isMobile) {
    return (
      resolveMediaUrl(b.mobile_bucket, b.mobile_path) ??
      resolveMediaUrl(b.desktop_bucket, b.desktop_path)
    );
  }
  return (
    resolveMediaUrl(b.desktop_bucket, b.desktop_path) ??
    resolveMediaUrl(b.mobile_bucket, b.mobile_path)
  );
}

export function BannerCarousel({
  placement = "home",
  rounded = false,
}: {
  placement?: string;
  rounded?: boolean;
}) {
  const { data: banners = [] } = useBanners({ activeOnly: true, placement });
  const [idx, setIdx] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % banners.length), 6000);
    return () => clearInterval(t);
  }, [banners.length]);

  if (!banners.length) return null;
  const b = banners[idx];
  const url = pickUrl(b, isMobile);
  if (!url || failedUrls.has(url)) return null;

  const radius = rounded ? "rounded-2xl" : "rounded-none";

  const inner = (
    <div
      className={`relative w-full overflow-hidden ${radius} aspect-square md:aspect-[16/6]`}
      style={{ background: "#111" }}
    >
      <img
        src={url}
        alt={(isMobile ? b.mobile_alt : b.desktop_alt) ?? b.title ?? "Banner"}
        className="absolute inset-0 h-full w-full object-cover"
        onError={() => setFailedUrls((prev) => new Set(prev).add(url))}
      />
      {(b.title || b.subtitle || b.button_text) && (
        <div className="absolute inset-0 flex flex-col justify-end gap-2 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-6 text-white md:justify-center md:p-16">
          <div className="max-w-xl space-y-3">
            {b.title && (
              <h2 className="text-3xl font-black leading-none tracking-tight drop-shadow md:text-5xl lg:text-6xl">
                {b.title.replace(/^\[DEMO\]\s*/, "")}
              </h2>
            )}
            {b.subtitle && (
              <p className="text-sm font-medium drop-shadow md:text-xl">{b.subtitle}</p>
            )}
            {b.button_text && b.button_link && (
              <span
                className="mt-2 inline-block w-fit rounded-md px-6 py-3 text-sm font-bold uppercase tracking-wide shadow-lg"
                style={{ background: "var(--sf-accent, #f97316)", color: "#fff" }}
              >
                {b.button_text}
              </span>
            )}
          </div>
        </div>
      )}
      {banners.length > 1 && (
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5">
          {banners.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIdx(i)}
              aria-label={`Banner ${i + 1}`}
              className={`h-2 rounded-full transition-all ${i === idx ? "w-8 bg-white" : "w-2 bg-white/60"}`}
            />
          ))}
        </div>
      )}
    </div>
  );

  return b.button_link ? (
    <a href={b.button_link} className="block">
      {inner}
    </a>
  ) : (
    inner
  );
}
