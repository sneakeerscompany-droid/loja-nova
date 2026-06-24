import { useHomeSettings } from "@/hooks/useHomeSettings";

export function PromoBar() {
  const { data } = useHomeSettings();
  const promo = data?.promo_bar;
  if (!promo?.active || !promo.text) return null;

  const inner = (
    <div className="mx-auto flex max-w-[1500px] flex-col items-center justify-center gap-0.5 px-4 py-2 text-center sm:px-6 md:px-8">
      <span className="text-sm font-bold tracking-tight sm:text-base md:text-lg">{promo.text}</span>
      {promo.subtext && (
        <span className="text-[11px] opacity-90 sm:text-xs">{promo.subtext}</span>
      )}
    </div>
  );

  const style = { background: promo.bg_color, color: promo.text_color };

  if (promo.link) {
    return (
      <a href={promo.link} style={style} className="block transition-opacity hover:opacity-90">
        {inner}
      </a>
    );
  }
  return <div style={style}>{inner}</div>;
}
