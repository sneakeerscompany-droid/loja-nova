import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useThemeSettings, useUpdateThemeSettings } from "@/hooks/useAppSettings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/admin/tema")({
  component: TemaPage,
});

const COLOR_FIELDS = [
  ["background_color", "Fundo"],
  ["primary_color", "Primária"],
  ["secondary_color", "Secundária"],
  ["accent_color", "Destaque"],
  ["success_color", "Sucesso"],
  ["text_color", "Texto"],
] as const;

const FONTS = ["Outfit", "Inter", "Poppins", "Montserrat", "Roboto"] as const;

function TemaPage() {
  const q = useThemeSettings();
  const m = useUpdateThemeSettings();
  const [form, setForm] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!q.data) return;
    setForm({
      background_color: q.data.background_color,
      primary_color: q.data.primary_color,
      secondary_color: q.data.secondary_color,
      accent_color: q.data.accent_color,
      success_color: q.data.success_color,
      text_color: q.data.text_color,
      font_family: q.data.font_family,
      border_radius: q.data.border_radius,
      container_width: q.data.container_width,
      card_style: q.data.card_style,
      button_style: q.data.button_style,
    });
  }, [q.data]);

  function set(k: string, v: string) { setForm((f) => ({ ...f, [k]: v })); }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    m.mutate(form as never, {
      onSuccess: () => toast({ title: "Tema salvo. Aplica-se apenas ao storefront." }),
      onError: (err) => toast({ title: "Erro", description: String(err), variant: "destructive" }),
    });
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="text-2xl font-semibold">Tema</h1>
        <p className="text-sm text-muted-foreground">
          Estes valores afetam apenas a loja pública via CSS vars em <code>[data-storefront]</code>. O admin não muda.
        </p>
      </header>

      <Card>
        <CardHeader><CardTitle>Cores</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {COLOR_FIELDS.map(([k, label]) => (
                <div key={k} className="space-y-1.5">
                  <Label>{label}</Label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="color"
                      value={toHex(form[k] ?? "#000000")}
                      onChange={(e) => set(k, e.target.value)}
                      className="h-9 w-12 rounded border"
                    />
                    <Input value={form[k] ?? ""} onChange={(e) => set(k, e.target.value)} />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Fonte</Label>
                <select
                  className="w-full h-9 rounded-md border bg-background px-3 text-sm"
                  value={form.font_family ?? "Inter"}
                  onChange={(e) => set("font_family", e.target.value)}
                >
                  {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <FieldRow label="Border radius" value={form.border_radius ?? ""} onChange={(v) => set("border_radius", v)} />
              <FieldRow label="Largura do container" value={form.container_width ?? ""} onChange={(v) => set("container_width", v)} />
              <FieldRow label="Estilo do card" value={form.card_style ?? ""} onChange={(v) => set("card_style", v)} />
              <FieldRow label="Estilo do botão" value={form.button_style ?? ""} onChange={(v) => set("button_style", v)} />
            </div>

            <Button type="submit" disabled={m.isPending}>{m.isPending ? "Salvando…" : "Salvar"}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function FieldRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function toHex(v: string) {
  return /^#[0-9a-fA-F]{6}$/.test(v) ? v : "#000000";
}
