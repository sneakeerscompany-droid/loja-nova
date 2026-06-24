import { useStoreSettings } from "@/hooks/useAppSettings";
import { usePages } from "@/hooks/usePages";
import { useHomeSettings } from "@/hooks/useHomeSettings";
import { Link } from "@tanstack/react-router";

// Número fixo da assinatura — não editável
const STUDIO_WHATSAPP = "5562992513595";
const STUDIO_DISPLAY = "+55 62 9251-3595";

type SocialKey = "instagram" | "facebook" | "tiktok" | "youtube" | "whatsapp";

function SocialIcon({ kind, mono }: { kind: SocialKey; mono: boolean }) {
  const fill = mono ? "currentColor" : undefined;
  const common = { width: 20, height: 20, viewBox: "0 0 24 24" } as const;
  switch (kind) {
    case "instagram":
      return (
        <svg {...common} fill={fill ?? "url(#ig-grad)"} aria-hidden>
          <defs>
            <linearGradient id="ig-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f9ce34" />
              <stop offset="50%" stopColor="#ee2a7b" />
              <stop offset="100%" stopColor="#6228d7" />
            </linearGradient>
          </defs>
          <path d="M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 1.9.3 2.3.4.6.2 1 .5 1.5 1s.8.9 1 1.5c.2.5.4 1.2.4 2.3.1 1.2.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.3 1.9-.4 2.3-.2.6-.5 1-1 1.5s-.9.8-1.5 1c-.5.2-1.2.4-2.3.4-1.2.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.9-.3-2.3-.4-.6-.2-1-.5-1.5-1s-.8-.9-1-1.5c-.2-.5-.4-1.2-.4-2.3C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8c.1-1.2.3-1.9.4-2.3.2-.6.5-1 1-1.5s.9-.8 1.5-1c.5-.2 1.2-.4 2.3-.4C8.4 2.2 8.8 2.2 12 2.2zm0 1.8c-3.1 0-3.5 0-4.7.1-1 .1-1.6.2-2 .4-.5.2-.9.4-1.2.8-.4.4-.6.7-.8 1.2-.1.4-.3 1-.4 2-.1 1.2-.1 1.5-.1 4.7s0 3.5.1 4.7c.1 1 .2 1.6.4 2 .2.5.4.9.8 1.2.4.4.7.6 1.2.8.4.1 1 .3 2 .4 1.2.1 1.5.1 4.7.1s3.5 0 4.7-.1c1-.1 1.6-.2 2-.4.5-.2.9-.4 1.2-.8.4-.4.6-.7.8-1.2.1-.4.3-1 .4-2 .1-1.2.1-1.5.1-4.7s0-3.5-.1-4.7c-.1-1-.2-1.6-.4-2-.2-.5-.4-.9-.8-1.2-.4-.4-.7-.6-1.2-.8-.4-.1-1-.3-2-.4-1.2-.1-1.5-.1-4.7-.1zm0 3.1a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8zm0 1.8a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2zm5.1-2a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3z" />
        </svg>
      );
    case "facebook":
      return (
        <svg {...common} fill={fill ?? "#1877F2"} aria-hidden>
          <path d="M22 12a10 10 0 1 0-11.6 9.9v-7H8v-3h2.4V9.4c0-2.4 1.4-3.7 3.6-3.7 1 0 2.1.2 2.1.2v2.3h-1.2c-1.2 0-1.5.7-1.5 1.5V12h2.6l-.4 3h-2.2v7A10 10 0 0 0 22 12z" />
        </svg>
      );
    case "tiktok":
      return (
        <svg {...common} fill={fill ?? "#000000"} aria-hidden>
          <path d="M19.6 6.7a5.4 5.4 0 0 1-3.2-1V15a5.7 5.7 0 1 1-5.7-5.7c.3 0 .6 0 .9.1v2.6a3.1 3.1 0 1 0 2.2 3V2h2.5a5.4 5.4 0 0 0 3.3 4.7z" />
        </svg>
      );
    case "youtube":
      return (
        <svg {...common} fill={fill ?? "#FF0000"} aria-hidden>
          <path d="M23 7.2s-.2-1.6-.9-2.3c-.8-.9-1.8-.9-2.2-1C16.6 3.6 12 3.6 12 3.6s-4.6 0-7.9.3c-.4 0-1.4.1-2.2 1C1.2 5.6 1 7.2 1 7.2S.8 9.1.8 11v1.9c0 1.9.2 3.7.2 3.7s.2 1.6.9 2.3c.8.9 1.9.9 2.3 1 1.7.2 7.8.3 7.8.3s4.6 0 7.9-.3c.4 0 1.4-.1 2.2-1 .7-.7.9-2.3.9-2.3s.2-1.9.2-3.7V11c0-1.9-.2-3.8-.2-3.8zM9.7 14.6V8.2l6 3.2-6 3.2z" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg {...common} fill={fill ?? "#25D366"} aria-hidden>
          <path d="M20.5 3.5A11 11 0 0 0 3 17l-1 5 5.1-1.3A11 11 0 1 0 20.5 3.5zM12 20a9 9 0 0 1-4.6-1.3l-.3-.2-3 .8.8-3-.2-.3A9 9 0 1 1 12 20zm5-6.4c-.3-.1-1.6-.8-1.9-.9-.3-.1-.4-.1-.6.1-.2.3-.7.9-.8 1.1-.2.1-.3.2-.6 0-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.5-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.4.2-.3.1-.3v-.3l-.9-2c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-.9.9-.9 2.2 0 1.3 1 2.6 1.1 2.7.1.2 2 3.1 4.8 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.6-.1 1.6-.7 1.9-1.3.2-.6.2-1.2.2-1.3-.1-.1-.2-.2-.4-.3z" />
        </svg>
      );
  }
}

export function Footer() {
  const { data: store } = useStoreSettings();
  const { data: pages = [] } = usePages({ publishedOnly: true });
  const { data: home } = useHomeSettings();
  const f = home?.footer;

  const bg = f?.bg_color ?? "#0a0a0a";
  const text = f?.text_color ?? "#e5e5e5";
  const heading = f?.heading_color ?? "#ffffff";
  const muted = f?.muted_color ?? "#a3a3a3";
  const border = f?.border_color ?? "#262626";
  const mono = (f?.icon_style ?? "mono") === "mono";

  const socials: { kind: SocialKey; href: string; label: string }[] = [
    store?.instagram_url && { kind: "instagram" as const, href: store.instagram_url, label: "Instagram" },
    store?.facebook_url && { kind: "facebook" as const, href: store.facebook_url, label: "Facebook" },
    store?.tiktok_url && { kind: "tiktok" as const, href: store.tiktok_url, label: "TikTok" },
    store?.youtube_url && { kind: "youtube" as const, href: store.youtube_url, label: "YouTube" },
    store?.whatsapp && {
      kind: "whatsapp" as const,
      href: `https://wa.me/${store.whatsapp.replace(/\D/g, "")}`,
      label: "WhatsApp",
    },
  ].filter(Boolean) as { kind: SocialKey; href: string; label: string }[];

  const PaymentBadges = () => (
    <div className="flex flex-wrap items-center gap-2 opacity-90" aria-label="Formas de pagamento">
      {["Pix", "Visa", "Master", "Elo", "Amex", "Hiper", "Boleto"].map((p) => (
        <span
          key={p}
          className="rounded border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide"
          style={{ borderColor: border, color: text, background: "transparent" }}
        >
          {p}
        </span>
      ))}
    </div>
  );

  const SecurityBadges = () => (
    <div className="flex flex-wrap items-center gap-2 opacity-90" aria-label="Selos de segurança">
      <span
        className="inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide"
        style={{ borderColor: border, color: text }}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M12 1 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-4z" />
        </svg>
        Site seguro · SSL
      </span>
      <span
        className="inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide"
        style={{ borderColor: border, color: text }}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3H9z" />
        </svg>
        Compra criptografada
      </span>
      <span
        className="inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide"
        style={{ borderColor: border, color: text }}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M3 4h13l1 3h4v10h-2a3 3 0 0 1-6 0H9a3 3 0 0 1-6 0H1V6a2 2 0 0 1 2-2zm3 14a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />
        </svg>
        Envio rastreado
      </span>
      <span
        className="inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide"
        style={{ borderColor: border, color: text }}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M21 12a9 9 0 1 1-3-6.7l1.4-1.5L21 8h-5l1.6-1.6A7 7 0 1 0 19 12h2z" />
        </svg>
        Troca em 7 dias
      </span>
    </div>
  );

  return (
    <footer
      className="mt-16"
      style={{ background: bg, color: text, borderTop: `1px solid ${border}` }}
    >
      <div className="mx-auto grid max-w-[1500px] gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 md:grid-cols-4 md:px-8">
        <div className="space-y-2">
          <h3 className="text-sm font-bold uppercase tracking-wide" style={{ color: heading }}>
            {store?.store_name ?? "Loja"}
          </h3>
          {store?.address && <p className="text-xs" style={{ color: muted }}>{store.address}</p>}
          {(store?.city || store?.state) && (
            <p className="text-xs" style={{ color: muted }}>
              {store?.city}{store?.state ? ` — ${store.state}` : ""}
            </p>
          )}
          {store?.support_email && (
            <p className="text-xs">
              <a href={`mailto:${store.support_email}`} className="hover:underline" style={{ color: text }}>
                {store.support_email}
              </a>
            </p>
          )}
          {store?.whatsapp && (
            <p className="text-xs" style={{ color: muted }}>WhatsApp: {store.whatsapp}</p>
          )}
        </div>

        <div>
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wide" style={{ color: heading }}>
            Institucional
          </h3>
          <ul className="space-y-1 text-sm">
            {pages.length === 0 ? (
              <li className="text-xs" style={{ color: muted }}>Nenhuma página publicada</li>
            ) : (
              pages.map((p) => (
                <li key={p.id}>
                  <Link
                    to="/pagina/$slug"
                    params={{ slug: p.slug }}
                    className="hover:underline"
                    style={{ color: text }}
                  >
                    {p.title}
                  </Link>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="space-y-3">
          {(f?.show_payment_badges ?? true) && (
            <>
              <h3 className="text-sm font-bold uppercase tracking-wide" style={{ color: heading }}>
                Formas de pagamento
              </h3>
              <PaymentBadges />
            </>
          )}
          {(f?.show_security_badges ?? true) && (
            <>
              <h3 className="mt-4 text-sm font-bold uppercase tracking-wide" style={{ color: heading }}>
                Compra segura
              </h3>
              <SecurityBadges />
            </>
          )}
        </div>

        {(f?.show_socials ?? true) && (
          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wide" style={{ color: heading }}>
              Siga a gente
            </h3>
            {socials.length === 0 ? (
              <p className="text-xs" style={{ color: muted }}>
                Configure as redes em Configurações → Loja.
              </p>
            ) : (
              <ul className="flex flex-wrap items-center gap-3">
                {socials.map((s) => (
                  <li key={s.kind}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label}
                      title={s.label}
                      className="inline-grid h-10 w-10 place-items-center rounded-full border transition-opacity hover:opacity-80"
                      style={{ borderColor: border, color: text }}
                    >
                      <SocialIcon kind={s.kind} mono={mono} />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <div
        className="flex flex-col items-center justify-between gap-2 px-4 py-4 text-center text-xs sm:flex-row sm:px-8"
        style={{ borderTop: `1px solid ${border}`, color: muted }}
      >
        <span>
          © {new Date().getFullYear()} {store?.store_name ?? "Loja"}. Todos os direitos reservados.
        </span>
        <span>
          Feito com{" "}
          <a
            href={`https://wa.me/${STUDIO_WHATSAPP}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold hover:underline"
            style={{ color: text }}
            title={`Studio Jean · WhatsApp ${STUDIO_DISPLAY}`}
          >
            studio.jean
          </a>
        </span>
      </div>
    </footer>
  );
}
