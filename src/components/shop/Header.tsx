import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useCategories } from "@/hooks/useCategories";
import { useStoreSettings } from "@/hooks/useAppSettings";
import { useHomeSettings } from "@/hooks/useHomeSettings";
import { useCart } from "@/hooks/useCart";
import { PromoBar } from "./PromoBar";
import { resolveMediaUrl } from "@/utils/media";

export function Header() {
  const { data: cats = [] } = useCategories({ onlyActive: true });
  const { data: store } = useStoreSettings();
  const { data: home } = useHomeSettings();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const { totals } = useCart();
  const [openMenu, setOpenMenu] = useState(false);

  const topbar = home?.topbar;
  const menu = home?.menu;

  const bg = topbar?.bg_color ?? "#000";
  const fg = topbar?.text_color ?? "#fff";

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    navigate({ to: "/busca", search: { q: term } });
  };

  return (
    <header className="sticky top-0 z-30 shadow-sm" style={{ fontFamily: "inherit" }}>
      <PromoBar />

      {/* Topbar marketplace */}
      <div style={{ background: bg, color: fg }}>
        <div className="mx-auto grid h-[64px] max-w-[1500px] grid-cols-[auto_1fr_auto] items-center gap-3 px-4 sm:px-6 md:h-20 md:gap-6 md:px-8">
          {/* Esquerda: burger + logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpenMenu((v) => !v)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-md md:hidden"
              style={{ color: fg }}
              aria-label="Abrir menu"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6h18M3 12h18M3 18h18" />
              </svg>
            </button>

            <Link
              to="/"
              className="shrink-0 truncate text-xl font-black tracking-tight md:text-[26px]"
              style={{ color: fg, letterSpacing: "-0.03em", lineHeight: 1 }}
            >
              {(() => {
                const logoUrl = resolveMediaUrl(store?.logo_bucket, store?.logo_path);
                const h = Number(store?.logo_height);
                const logoH = Number.isFinite(h) && h > 0 ? h : 44;
                if (logoUrl) {
                  return (
                    <img
                      src={logoUrl}
                      alt={store?.store_name ?? "Loja"}
                      className="w-auto object-contain"
                      style={{ height: `${logoH}px` }}
                    />
                  );
                }
                return store?.store_name ?? "Loja";
              })()}
            </Link>
          </div>

          {/* Centro: search desktop */}
          <form onSubmit={onSearch} className="hidden justify-self-center w-full max-w-[560px] md:flex">
            <div
              className="flex h-11 w-full items-center overflow-hidden rounded-full shadow-sm"
              style={{ background: topbar?.search_bg_color ?? "#fff" }}
            >
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={topbar?.search_placeholder ?? "O que você procura hoje?"}
                className="h-full w-full bg-transparent px-5 text-[14px] outline-none placeholder:opacity-60"
                style={{ color: topbar?.search_text_color ?? "#111" }}
              />
              <button
                type="submit"
                className="grid h-full w-12 shrink-0 place-items-center"
                style={{ color: topbar?.search_icon_color ?? "#111" }}
                aria-label="Buscar"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </button>
            </div>
          </form>
          {/* Spacer mobile (mantém grid 3 colunas) */}
          <div className="md:hidden" />

          {/* Direita: ações */}
          <div className="flex shrink-0 items-center justify-end gap-1 md:gap-4" style={{ color: fg }}>
            {topbar?.show_wishlist !== false && (
              <Link
                to="/minha-conta"
                className="hidden items-center gap-2 text-sm font-medium md:inline-flex"
                aria-label="Lista de desejos"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                <span>Favoritos</span>
              </Link>
            )}

            {topbar?.show_login !== false && (
              <Link
                to="/auth"
                className="hidden items-center gap-2 text-sm font-medium md:inline-flex"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21c0-4 4-7 8-7s8 3 8 7" />
                </svg>
                <span>Entrar</span>
              </Link>
            )}


            {topbar?.show_cart !== false && (
              <Link
                to="/carrinho"
                className="relative grid h-10 w-10 place-items-center"
                aria-label="Carrinho"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                  <path d="M3 6h18" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                {totals.itemCount > 0 && (
                  <span
                    className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-bold"
                    style={{ background: "var(--sf-accent, #16a34a)", color: "#fff" }}
                  >
                    {totals.itemCount}
                  </span>
                )}
              </Link>
            )}
          </div>
        </div>

        {/* Search mobile — abaixo */}
        <form onSubmit={onSearch} className="px-4 pb-3 md:hidden">
          <div
            className="flex h-11 w-full items-center overflow-hidden rounded-full"
            style={{ background: topbar?.search_bg_color ?? "#fff" }}
          >
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={topbar?.search_placeholder ?? "O que você procura hoje?"}
              className="h-full w-full bg-transparent px-5 text-sm outline-none placeholder:opacity-60"
              style={{ color: topbar?.search_text_color ?? "#111" }}
            />
            <button
              type="submit"
              className="grid h-full w-12 shrink-0 place-items-center"
              style={{ color: topbar?.search_icon_color ?? "#111" }}
              aria-label="Buscar"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </button>
          </div>
        </form>
      </div>

      {/* Menu de categorias */}
      <nav
        className={`border-b md:block ${openMenu ? "block" : "hidden"}`}
        style={{
          background: menu?.bg_color ?? "#fff",
          color: menu?.text_color ?? "#111",
          borderColor: "color-mix(in oklab, currentColor 12%, transparent)",
        }}
      >
        <div
          className={`mx-auto flex max-w-[1500px] items-center px-4 sm:px-6 md:justify-center md:px-8 ${
            menu?.mobile_mode === "drawer"
              ? "flex-col items-start gap-2 py-2 md:flex-row md:gap-x-7 md:py-2"
              : "gap-x-5 overflow-x-auto py-2 md:flex-wrap md:gap-x-7 md:overflow-visible"
          } text-sm`}
        >
          {cats.length === 0 ? (
            <span className="opacity-60">Sem categorias</span>
          ) : (
            cats.map((c) => (
              <Link
                key={c.id}
                to="/categoria/$slug"
                params={{ slug: c.slug }}
                search={{ sort: "recent", page: 1 }}
                className="shrink-0 whitespace-nowrap text-[13px] font-semibold uppercase tracking-wide transition-colors"
                onClick={() => setOpenMenu(false)}
                style={{ color: menu?.text_color ?? "#111" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = menu?.hover_color ?? "#dc2626")}
                onMouseLeave={(e) => (e.currentTarget.style.color = menu?.text_color ?? "#111")}
              >
                {c.name}
              </Link>
            ))
          )}
        </div>
      </nav>
    </header>
  );
}
