import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useHomeSettings, useUpdateHomeSettings } from "@/hooks/useHomeSettings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import type {
  HomeDailyDeals,
  HomeFooter,
  HomeMenu,
  HomeProductCard,
  HomePromoBar,
  HomePromoStrip,
  HomeSettings,
  HomeSettingsPatch,
  HomeTopbar,
} from "@/types/home";

export const Route = createFileRoute("/admin/home")({
  component: AdminHomePage,
});

// ---------------------------------------------------------------------------
// Pequenos componentes de campo — apenas controles, sem regra de negócio.
// ---------------------------------------------------------------------------

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value || "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 cursor-pointer rounded border bg-background"
          aria-label={label}
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="font-mono text-xs"
        />
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

function SwitchField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between rounded-md border p-3">
      <span className="text-sm">{label}</span>
      <Switch checked={value} onCheckedChange={onChange} />
    </label>
  );
}

// ---------------------------------------------------------------------------
// Página
// ---------------------------------------------------------------------------

function AdminHomePage() {
  const { data, isLoading } = useHomeSettings();
  const update = useUpdateHomeSettings();
  const [draft, setDraft] = useState<HomeSettings | null>(null);

  useEffect(() => {
    if (data && !draft) setDraft(data);
  }, [data, draft]);

  if (isLoading || !draft) {
    return <div className="p-6 text-sm text-muted-foreground">Carregando configurações da Home…</div>;
  }

  const set = <K extends keyof HomeSettingsPatch>(key: K, value: HomeSettingsPatch[K]) =>
    setDraft((d) => (d ? ({ ...d, [key]: value } as HomeSettings) : d));

  const setTopbar = (patch: Partial<HomeTopbar>) =>
    set("topbar", { ...draft.topbar, ...patch });
  const setMenu = (patch: Partial<HomeMenu>) =>
    set("menu", { ...draft.menu, ...patch });
  const setPromoBar = (patch: Partial<HomePromoBar>) =>
    set("promo_bar", { ...draft.promo_bar, ...patch });
  const setDailyDeals = (patch: Partial<HomeDailyDeals>) =>
    set("daily_deals", { ...draft.daily_deals, ...patch });
  const setProductCard = (patch: Partial<HomeProductCard>) =>
    set("product_card", { ...draft.product_card, ...patch });
  const setFooter = (patch: Partial<HomeFooter>) =>
    set("footer", { ...(draft.footer ?? ({} as HomeFooter)), ...patch });

  const setStrip = (idx: number, patch: Partial<HomePromoStrip>) => {
    const next = [...draft.promo_strips];
    next[idx] = { ...next[idx], ...patch };
    set("promo_strips", next);
  };
  const addStrip = () => {
    if (draft.promo_strips.length >= 4) return;
    set("promo_strips", [
      ...draft.promo_strips,
      { active: true, text: "Novo bloco", link: "", bg_color: "#ffffff", text_color: "#0a0a0a", border_color: "#e5e5e5" },
    ]);
  };
  const removeStrip = (idx: number) => {
    set("promo_strips", draft.promo_strips.filter((_, i) => i !== idx));
  };

  const onSave = async () => {
    try {
      await update.mutateAsync({
        topbar: draft.topbar,
        menu: draft.menu,
        promo_bar: draft.promo_bar,
        promo_strips: draft.promo_strips,
        daily_deals: draft.daily_deals,
        product_card: draft.product_card,
        footer: draft.footer,
      });
      toast.success("Configurações da Home salvas.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar.");
    }
  };

  const onReset = () => data && setDraft(data);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Home da Loja</h1>
          <p className="text-sm text-muted-foreground">
            Configure o topo, menu, faixas, ofertas do dia e o visual dos cards de produto.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onReset} disabled={update.isPending}>
            Descartar
          </Button>
          <Button onClick={onSave} disabled={update.isPending}>
            {update.isPending ? "Salvando…" : "Salvar alterações"}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="topbar" className="space-y-4">
        <TabsList className="flex w-full flex-wrap">
          <TabsTrigger value="topbar">Topo</TabsTrigger>
          <TabsTrigger value="menu">Menu</TabsTrigger>
          <TabsTrigger value="promo_bar">Barra promocional</TabsTrigger>
          <TabsTrigger value="strips">Faixas</TabsTrigger>
          <TabsTrigger value="daily_deals">Ofertas do dia</TabsTrigger>
          <TabsTrigger value="product_card">Card de produto</TabsTrigger>
          <TabsTrigger value="footer">Rodapé</TabsTrigger>
        </TabsList>

        {/* TOPO */}
        <TabsContent value="topbar">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Topo da loja</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <ColorField label="Cor de fundo" value={draft.topbar.bg_color} onChange={(v) => setTopbar({ bg_color: v })} />
              <ColorField label="Cor dos textos/ícones" value={draft.topbar.text_color} onChange={(v) => setTopbar({ text_color: v })} />
              <ColorField label="Fundo da busca" value={draft.topbar.search_bg_color} onChange={(v) => setTopbar({ search_bg_color: v })} />
              <ColorField label="Texto da busca" value={draft.topbar.search_text_color} onChange={(v) => setTopbar({ search_text_color: v })} />
              <ColorField label="Ícone da busca" value={draft.topbar.search_icon_color} onChange={(v) => setTopbar({ search_icon_color: v })} />
              <TextField label="Placeholder da busca" value={draft.topbar.search_placeholder} onChange={(v) => setTopbar({ search_placeholder: v })} />
              <div className="md:col-span-2 grid gap-3 sm:grid-cols-3">
                <SwitchField label="Mostrar Lista de Desejos" value={draft.topbar.show_wishlist} onChange={(v) => setTopbar({ show_wishlist: v })} />
                <SwitchField label="Mostrar Login" value={draft.topbar.show_login} onChange={(v) => setTopbar({ show_login: v })} />
                <SwitchField label="Mostrar Carrinho" value={draft.topbar.show_cart} onChange={(v) => setTopbar({ show_cart: v })} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* MENU */}
        <TabsContent value="menu">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Menu de categorias</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <ColorField label="Cor de fundo" value={draft.menu.bg_color} onChange={(v) => setMenu({ bg_color: v })} />
              <ColorField label="Cor do texto" value={draft.menu.text_color} onChange={(v) => setMenu({ text_color: v })} />
              <ColorField label="Cor hover" value={draft.menu.hover_color} onChange={(v) => setMenu({ hover_color: v })} />
              <div className="space-y-1.5">
                <Label className="text-xs">Modo no mobile</Label>
                <select
                  value={draft.menu.mobile_mode}
                  onChange={(e) => setMenu({ mobile_mode: e.target.value as HomeMenu["mobile_mode"] })}
                  className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                >
                  <option value="scroll">Scroll horizontal</option>
                  <option value="drawer">Menu drawer</option>
                </select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PROMO BAR */}
        <TabsContent value="promo_bar">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Barra promocional</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <SwitchField label="Ativar barra promocional" value={draft.promo_bar.active} onChange={(v) => setPromoBar({ active: v })} />
              </div>
              <TextField label="Texto principal" value={draft.promo_bar.text} onChange={(v) => setPromoBar({ text: v })} />
              <TextField label="Texto secundário" value={draft.promo_bar.subtext} onChange={(v) => setPromoBar({ subtext: v })} />
              <ColorField label="Cor de fundo" value={draft.promo_bar.bg_color} onChange={(v) => setPromoBar({ bg_color: v })} />
              <ColorField label="Cor do texto" value={draft.promo_bar.text_color} onChange={(v) => setPromoBar({ text_color: v })} />
              <TextField label="Link (opcional)" value={draft.promo_bar.link} onChange={(v) => setPromoBar({ link: v })} placeholder="/categoria/promocoes" />
            </CardContent>
          </Card>
        </TabsContent>

        {/* PROMO STRIPS */}
        <TabsContent value="strips">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Faixas abaixo do banner</CardTitle>
              <p className="text-xs text-muted-foreground">Até 4 blocos clicáveis.</p>
            </CardHeader>
            <CardContent className="space-y-6">
              {draft.promo_strips.length === 0 && (
                <p className="text-sm text-muted-foreground">Nenhum bloco. Clique em "Adicionar bloco" para começar.</p>
              )}
              {draft.promo_strips.map((s, i) => (
                <div key={i} className="rounded-lg border p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">Bloco {i + 1}</h3>
                    <div className="flex items-center gap-2">
                      <SwitchField label="Ativo" value={s.active} onChange={(v) => setStrip(i, { active: v })} />
                      <Button type="button" variant="ghost" size="sm" onClick={() => removeStrip(i)}>Remover</Button>
                    </div>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <TextField label="Texto" value={s.text} onChange={(v) => setStrip(i, { text: v })} />
                    <TextField label="Link" value={s.link} onChange={(v) => setStrip(i, { link: v })} placeholder="/categoria/..." />
                    <ColorField label="Fundo" value={s.bg_color} onChange={(v) => setStrip(i, { bg_color: v })} />
                    <ColorField label="Texto" value={s.text_color} onChange={(v) => setStrip(i, { text_color: v })} />
                    <ColorField label="Borda" value={s.border_color} onChange={(v) => setStrip(i, { border_color: v })} />
                  </div>
                </div>
              ))}
              {draft.promo_strips.length < 4 && (
                <Button type="button" variant="outline" onClick={addStrip}>+ Adicionar bloco</Button>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* DAILY DEALS */}
        <TabsContent value="daily_deals">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ofertas do dia</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <SwitchField label="Ativar faixa de Ofertas do dia" value={draft.daily_deals.active} onChange={(v) => setDailyDeals({ active: v })} />
              </div>
              <TextField label="Título" value={draft.daily_deals.title} onChange={(v) => setDailyDeals({ title: v })} />
              <TextField label="Texto lateral" value={draft.daily_deals.side_text} onChange={(v) => setDailyDeals({ side_text: v })} />
              <ColorField label="Fundo" value={draft.daily_deals.bg_color} onChange={(v) => setDailyDeals({ bg_color: v })} />
              <ColorField label="Texto" value={draft.daily_deals.text_color} onChange={(v) => setDailyDeals({ text_color: v })} />
              <div className="space-y-1.5">
                <Label className="text-xs">Duração do contador (minutos)</Label>
                <Input
                  type="number"
                  min={1}
                  max={1440}
                  value={draft.daily_deals.duration_minutes}
                  onChange={(e) => setDailyDeals({ duration_minutes: Math.max(1, Number(e.target.value) || 15) })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PRODUCT CARD */}
        <TabsContent value="product_card">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Card de produto</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <ColorField label="Fundo da faixa de desconto" value={draft.product_card.discount_bg_color} onChange={(v) => setProductCard({ discount_bg_color: v })} />
              <ColorField label="Texto da faixa de desconto" value={draft.product_card.discount_text_color} onChange={(v) => setProductCard({ discount_text_color: v })} />
              <ColorField label="Cor das estrelas" value={draft.product_card.star_color} onChange={(v) => setProductCard({ star_color: v })} />
              <ColorField label="Cor do preço" value={draft.product_card.price_color} onChange={(v) => setProductCard({ price_color: v })} />
              <ColorField label="Cor do PIX" value={draft.product_card.pix_color} onChange={(v) => setProductCard({ pix_color: v })} />
              <div className="grid gap-3 sm:grid-cols-3 md:col-span-2">
                <SwitchField label="Exibir estrelas" value={draft.product_card.show_stars} onChange={(v) => setProductCard({ show_stars: v })} />
                <SwitchField label="Exibir PIX" value={draft.product_card.show_pix} onChange={(v) => setProductCard({ show_pix: v })} />
                <SwitchField label="Exibir parcelamento" value={draft.product_card.show_installments} onChange={(v) => setProductCard({ show_installments: v })} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* FOOTER */}
        <TabsContent value="footer">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Rodapé</CardTitle>
              <p className="text-xs text-muted-foreground">
                Os links das redes sociais vêm de Configurações → Loja. Ao preencher uma URL lá, o ícone aparece aqui automaticamente.
              </p>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <ColorField label="Cor de fundo" value={draft.footer?.bg_color ?? "#0a0a0a"} onChange={(v) => setFooter({ bg_color: v })} />
              <ColorField label="Cor do texto" value={draft.footer?.text_color ?? "#e5e5e5"} onChange={(v) => setFooter({ text_color: v })} />
              <ColorField label="Cor dos títulos" value={draft.footer?.heading_color ?? "#ffffff"} onChange={(v) => setFooter({ heading_color: v })} />
              <ColorField label="Cor secundária (muted)" value={draft.footer?.muted_color ?? "#a3a3a3"} onChange={(v) => setFooter({ muted_color: v })} />
              <ColorField label="Cor das bordas" value={draft.footer?.border_color ?? "#262626"} onChange={(v) => setFooter({ border_color: v })} />
              <div className="space-y-1.5">
                <Label className="text-xs">Estilo dos ícones de redes sociais</Label>
                <select
                  value={draft.footer?.icon_style ?? "mono"}
                  onChange={(e) => setFooter({ icon_style: e.target.value as HomeFooter["icon_style"] })}
                  className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                >
                  <option value="mono">Preto e branco (segue a cor do texto)</option>
                  <option value="color">Coloridos (cores originais da marca)</option>
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-3 md:col-span-2">
                <SwitchField label="Mostrar ícones de redes sociais" value={draft.footer?.show_socials ?? true} onChange={(v) => setFooter({ show_socials: v })} />
                <SwitchField label="Mostrar selos de pagamento" value={draft.footer?.show_payment_badges ?? true} onChange={(v) => setFooter({ show_payment_badges: v })} />
                <SwitchField label="Mostrar selos de segurança" value={draft.footer?.show_security_badges ?? true} onChange={(v) => setFooter({ show_security_badges: v })} />
              </div>
              <div className="md:col-span-2 rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                Assinatura fixa: <strong>Feito com studio.jean</strong> · WhatsApp <strong>+55 62 9251-3595</strong> — não editável.
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
