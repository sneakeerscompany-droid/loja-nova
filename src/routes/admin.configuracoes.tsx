import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import {
  useStoreSettings, useUpdateStoreSettings,
  useSeoSettings, useUpdateSeoSettings,
  usePaymentSettings, useUpdatePaymentSettings,
  useShippingSettings, useUpdateShippingSettings,
} from "@/hooks/useAppSettings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/lib/toast";
import { FileUploader } from "@/components/admin/FileUploader";
import { resolveMediaUrl } from "@/utils/media";

export const Route = createFileRoute("/admin/configuracoes")({
  component: ConfiguracoesPage,
});

function ConfiguracoesPage() {
  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="text-2xl font-semibold">Configurações</h1>
        <p className="text-sm text-muted-foreground">Dados da loja, SEO, pagamento e envio.</p>
      </header>
      <StoreSection />
      <SeoSection />
      <PaymentSection />
      <ShippingSection />
    </div>
  );
}

function StoreSection() {
  const q = useStoreSettings();
  const m = useUpdateStoreSettings();
  const [form, setForm] = useState<Record<string, string>>({});
  const [logo, setLogo] = useState<{ bucket: string | null; path: string | null }>({ bucket: null, path: null });
  const [logoHeight, setLogoHeight] = useState<number>(44);
  const [favicon, setFavicon] = useState<{ bucket: string | null; path: string | null }>({ bucket: null, path: null });

  useEffect(() => {
    if (!q.data) return;
    setForm({
      store_name: q.data.store_name ?? "",
      whatsapp: q.data.whatsapp ?? "",
      support_email: q.data.support_email ?? "",
      instagram_url: q.data.instagram_url ?? "",
      facebook_url: q.data.facebook_url ?? "",
      tiktok_url: q.data.tiktok_url ?? "",
      youtube_url: q.data.youtube_url ?? "",
      address: q.data.address ?? "",
      city: q.data.city ?? "",
      state: q.data.state ?? "",
      cep: q.data.cep ?? "",
    });
    setLogo({ bucket: q.data.logo_bucket, path: q.data.logo_path });
    const h = Number(q.data.logo_height);
    setLogoHeight(Number.isFinite(h) && h > 0 ? h : 44);
    setFavicon({ bucket: q.data.favicon_bucket, path: q.data.favicon_path });
  }, [q.data]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const h = Number(logoHeight);
    m.mutate(
      {
        ...form,
        logo_bucket: logo.bucket,
        logo_path: logo.path,
        logo_height: Number.isFinite(h) && h > 0 ? Math.round(h) : 44,
        favicon_bucket: favicon.bucket,
        favicon_path: favicon.path,
      } as never,
      {
        onSuccess: () => toast({ title: "Loja salva" }),
        onError: (err) => toast({ title: "Erro", description: String(err), variant: "destructive" }),
      },
    );
  }

  const logoUrl = resolveMediaUrl(logo.bucket, logo.path);
  const faviconUrl = resolveMediaUrl(favicon.bucket, favicon.path);

  return (
    <Card>
      <CardHeader><CardTitle>Loja</CardTitle></CardHeader>
      <CardContent className="space-y-6">
        <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            ["store_name", "Nome da loja"],
            ["whatsapp", "WhatsApp"],
            ["support_email", "E-mail de suporte"],
            ["instagram_url", "Instagram"],
            ["facebook_url", "Facebook"],
            ["tiktok_url", "TikTok"],
            ["youtube_url", "YouTube"],
            ["address", "Endereço"],
            ["city", "Cidade"],
            ["state", "Estado"],
            ["cep", "CEP"],
          ].map(([k, label]) => (
            <Field key={k} label={label} value={form[k] ?? ""} onChange={(v) => setForm((f) => ({ ...f, [k]: v }))} />
          ))}

          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t">
            <div className="space-y-2">
              <Label>Logo da loja</Label>
              {logoUrl && (
                <div className="flex items-center gap-3 rounded-md border bg-muted/30 p-2">
                  <img
                    src={logoUrl}
                    alt="Logo"
                    className="w-auto object-contain"
                    style={{ height: `${logoHeight}px` }}
                  />
                  <Button type="button" variant="ghost" size="sm" onClick={() => setLogo({ bucket: null, path: null })}>
                    Remover
                  </Button>
                </div>
              )}
              <FileUploader
                bucket="store-assets" prefix="logo" accept="image/png,image/jpeg,image/svg+xml,image/webp"
                label="Enviar logo"
                onUploaded={(r) => setLogo({ bucket: r.bucket, path: r.path })}
              />
              <div className="space-y-1.5 pt-2">
                <Label>Altura da logo (px)</Label>
                <div className="flex items-center gap-3">
                  <Input
                    type="range"
                    min={16}
                    max={120}
                    step={1}
                    value={logoHeight}
                    onChange={(e) => setLogoHeight(Number(e.target.value) || 44)}
                    className="flex-1"
                  />
                  <Input
                    type="number"
                    min={16}
                    max={200}
                    value={logoHeight}
                    onChange={(e) => setLogoHeight(Number(e.target.value) || 44)}
                    className="w-20"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">Aparece no topo da loja. PNG/SVG transparente recomendado.</p>
            </div>

            <div className="space-y-2">
              <Label>Favicon</Label>
              {faviconUrl && (
                <div className="flex items-center gap-3 rounded-md border bg-muted/30 p-2">
                  <img src={faviconUrl} alt="Favicon" className="h-8 w-8 object-contain" />
                  <Button type="button" variant="ghost" size="sm" onClick={() => setFavicon({ bucket: null, path: null })}>
                    Remover
                  </Button>
                </div>
              )}
              <FileUploader
                bucket="store-assets" prefix="favicon" accept="image/png,image/x-icon,image/svg+xml,image/vnd.microsoft.icon"
                label="Enviar favicon"
                onUploaded={(r) => setFavicon({ bucket: r.bucket, path: r.path })}
              />
              <p className="text-xs text-muted-foreground">Ícone exibido na aba do navegador. .ico ou .png 32x32/64x64.</p>
            </div>
          </div>

          <div className="md:col-span-2">
            <Button type="submit" disabled={m.isPending}>{m.isPending ? "Salvando…" : "Salvar"}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function SeoSection() {
  const q = useSeoSettings();
  const m = useUpdateSeoSettings();
  const [form, setForm] = useState<Record<string, string>>({});
  useEffect(() => { if (q.data) setForm({
    meta_title: q.data.meta_title ?? "",
    meta_description: q.data.meta_description ?? "",
    canonical_url: q.data.canonical_url ?? "",
  }); }, [q.data]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    m.mutate(form as never, {
      onSuccess: () => toast({ title: "SEO salvo" }),
      onError: (err) => toast({ title: "Erro", description: String(err), variant: "destructive" }),
    });
  }

  return (
    <Card>
      <CardHeader><CardTitle>SEO</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4">
          <Field label="Meta Title" value={form.meta_title ?? ""} onChange={(v) => setForm((f) => ({ ...f, meta_title: v }))} />
          <Field label="Meta Description" value={form.meta_description ?? ""} onChange={(v) => setForm((f) => ({ ...f, meta_description: v }))} />
          <Field label="Canonical URL" value={form.canonical_url ?? ""} onChange={(v) => setForm((f) => ({ ...f, canonical_url: v }))} />
          <Button type="submit" disabled={m.isPending}>{m.isPending ? "Salvando…" : "Salvar"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function PaymentSection() {
  const q = usePaymentSettings();
  const m = useUpdatePaymentSettings();
  const [form, setForm] = useState({
    pix_enabled: false, card_enabled: false, boleto_enabled: false,
    installments_enabled: false, max_installments: 1,
  });
  useEffect(() => { if (q.data) setForm({
    pix_enabled: q.data.pix_enabled,
    card_enabled: q.data.card_enabled,
    boleto_enabled: q.data.boleto_enabled,
    installments_enabled: q.data.installments_enabled,
    max_installments: q.data.max_installments,
  }); }, [q.data]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    m.mutate(form as never, {
      onSuccess: () => toast({ title: "Pagamento salvo" }),
      onError: (err) => toast({ title: "Erro", description: String(err), variant: "destructive" }),
    });
  }

  return (
    <Card>
      <CardHeader><CardTitle>Pagamento</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-3">
          <ToggleRow label="PIX" checked={form.pix_enabled} onChange={(v) => setForm((f) => ({ ...f, pix_enabled: v }))} />
          <ToggleRow label="Cartão" checked={form.card_enabled} onChange={(v) => setForm((f) => ({ ...f, card_enabled: v }))} />
          <ToggleRow label="Boleto" checked={form.boleto_enabled} onChange={(v) => setForm((f) => ({ ...f, boleto_enabled: v }))} />
          <ToggleRow label="Parcelamento" checked={form.installments_enabled} onChange={(v) => setForm((f) => ({ ...f, installments_enabled: v }))} />
          <Field
            label="Máx. parcelas" type="number"
            value={String(form.max_installments)}
            onChange={(v) => setForm((f) => ({ ...f, max_installments: Number(v) || 1 }))}
          />
          <Button type="submit" disabled={m.isPending}>{m.isPending ? "Salvando…" : "Salvar"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function ShippingSection() {
  const q = useShippingSettings();
  const m = useUpdateShippingSettings();
  const [form, setForm] = useState({ origin_cep: "", free_shipping_min_value: 0, local_pickup_enabled: false });
  useEffect(() => { if (q.data) setForm({
    origin_cep: q.data.origin_cep ?? "",
    free_shipping_min_value: q.data.free_shipping_min_value ?? 0,
    local_pickup_enabled: q.data.local_pickup_enabled,
  }); }, [q.data]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    m.mutate(form as never, {
      onSuccess: () => toast({ title: "Envio salvo" }),
      onError: (err) => toast({ title: "Erro", description: String(err), variant: "destructive" }),
    });
  }

  return (
    <Card>
      <CardHeader><CardTitle>Envio</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="CEP de origem" value={form.origin_cep} onChange={(v) => setForm((f) => ({ ...f, origin_cep: v }))} />
          <Field label="Frete grátis a partir de (R$)" type="number" value={String(form.free_shipping_min_value)} onChange={(v) => setForm((f) => ({ ...f, free_shipping_min_value: Number(v) || 0 }))} />
          <div className="md:col-span-2">
            <ToggleRow label="Retirada local" checked={form.local_pickup_enabled} onChange={(v) => setForm((f) => ({ ...f, local_pickup_enabled: v }))} />
          </div>
          <div className="md:col-span-2">
            <Button type="submit" disabled={m.isPending}>{m.isPending ? "Salvando…" : "Salvar"}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function Field({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(Boolean(v))} />
      <span>{label}</span>
    </label>
  );
}
