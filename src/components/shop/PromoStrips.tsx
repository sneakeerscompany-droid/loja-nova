import { useHomeSettings } from "@/hooks/useHomeSettings";

export function PromoStrips() {
  const { data } = useHomeSettings();
  const strips = (data?.promo_strips ?? []).filter((s) => s.active && s.text);
  if (strips.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {strips.slice(0, 4).map((s, i) => {
        const content = (
          <div
            className="flex h-full min-h-[64px] items-center justify-center rounded-md border px-4 py-5 text-center text-sm font-bold uppercase tracking-wide transition-transform hover:-translate-y-0.5 sm:text-base md:min-h-[72px] md:text-lg"
            style={{
              background: s.bg_color || "#111",
              color: s.text_color || "#fff",
              borderColor: s.border_color || "#fff",
              borderWidth: 2,
            }}
          >
            {s.text}
          </div>
        );
        return s.link ? (
          <a key={i} href={s.link} className="block">
            {content}
          </a>
        ) : (
          <div key={i}>{content}</div>
        );
      })}
    </div>
  );
}
