import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import { useBanners, useCreateBanner, useUpdateBanner, useDeleteBanner } from "@/hooks/useBanners";
import type { Banner } from "@/types/banner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { FileUploader } from "@/components/admin/FileUploader";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/admin/banners")({
  component: BannersPage,
});

type FormState = {
  title: string;
  subtitle: string;
  button_text: string;
  button_link: string;
  placement: string;
  sort_order: number;
  active: boolean;
  starts_at: string;
  ends_at: string;
  desktop_bucket: string | null;
  desktop_path: string | null;
  desktop_filename: string | null;
  desktop_mime_type: string | null;
  desktop_size: number | null;
  desktop_alt: string;
  mobile_bucket: string | null;
  mobile_path: string | null;
  mobile_filename: string | null;
  mobile_mime_type: string | null;
  mobile_size: number | null;
  mobile_alt: string;
};

const empty = (): FormState => ({
  title: "", subtitle: "", button_text: "", button_link: "",
  placement: "home_hero", sort_order: 0, active: true,
  starts_at: "", ends_at: "",
  desktop_bucket: null, desktop_path: null, desktop_filename: null,
  desktop_mime_type: null, desktop_size: null, desktop_alt: "",
  mobile_bucket: null, mobile_path: null, mobile_filename: null,
  mobile_mime_type: null, mobile_size: null, mobile_alt: "",
});

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDatetimeLocal(v: string): string | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function BannersPage() {
  const list = useBanners();
  const create = useCreateBanner();
  const update = useUpdateBanner();
  const remove = useDeleteBanner();

  const [editing, setEditing] = useState<Banner | null>(null);
  const [form, setForm] = useState<FormState>(empty());

  useEffect(() => {
    if (editing) {
      setForm({
        title: editing.title ?? "", subtitle: editing.subtitle ?? "",
        button_text: editing.button_text ?? "", button_link: editing.button_link ?? "",
        placement: editing.placement ?? "home_hero", sort_order: editing.sort_order ?? 0,
        active: editing.active, starts_at: toDatetimeLocal(editing.starts_at),
        ends_at: toDatetimeLocal(editing.ends_at),
        desktop_bucket: editing.desktop_bucket, desktop_path: editing.desktop_path,
        desktop_filename: editing.desktop_filename, desktop_mime_type: editing.desktop_mime_type,
        desktop_size: editing.desktop_size, desktop_alt: editing.desktop_alt ?? "",
        mobile_bucket: editing.mobile_bucket, mobile_path: editing.mobile_path,
        mobile_filename: editing.mobile_filename, mobile_mime_type: editing.mobile_mime_type,
        mobile_size: editing.mobile_size, mobile_alt: editing.mobile_alt ?? "",
      });
    } else setForm(empty());
  }, [editing]);

  function set<K extends keyof FormState>(k: K, v: FormState[K]) { setForm((f) => ({ ...f, [k]: v })); }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const payload: Partial<Banner> = {
      title: form.title || null,
      subtitle: form.subtitle || null,
      button_text: form.button_text || null,
      button_link: form.button_link || null,
      placement: form.placement || null,
      sort_order: form.sort_order,
      active: form.active,
      starts_at: fromDatetimeLocal(form.starts_at),
      ends_at: fromDatetimeLocal(form.ends_at),
      desktop_bucket: form.desktop_bucket,
      desktop_path: form.desktop_path,
      desktop_filename: form.desktop_filename,
      desktop_mime_type: form.desktop_mime_type,
      desktop_size: form.desktop_size,
      desktop_alt: form.desktop_alt || null,
      mobile_bucket: form.mobile_bucket,
      mobile_path: form.mobile_path,
      mobile_filename: form.mobile_filename,
      mobile_mime_type: form.mobile_mime_type,
      mobile_size: form.mobile_size,
      mobile_alt: form.mobile_alt || null,
    };
    const opts = {
      onSuccess: () => { toast({ title: "Salvo" }); setEditing(null); },
      onError: (err: unknown) => toast({ title: "Erro", description: String(err), variant: "destructive" as const }),
    };
    if (editing) update.mutate({ id: editing.id, patch: payload }, opts);
    else create.mutate(payload, opts);
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Banners</h1>
          <p className="text-sm text-muted-foreground">Banners da loja por placement.</p>
        </div>
        {editing && <Button variant="outline" onClick={() => setEditing(null)}>Novo banner</Button>}
      </header>

      <Card>
        <CardHeader><CardTitle>{editing ? `Editar: ${editing.title ?? editing.id}` : "Novo banner"}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Título" value={form.title} onChange={(v) => set("title", v)} />
            <Field label="Subtítulo" value={form.subtitle} onChange={(v) => set("subtitle", v)} />
            <Field label="Texto do botão" value={form.button_text} onChange={(v) => set("button_text", v)} />
            <Field label="Link do botão" value={form.button_link} onChange={(v) => set("button_link", v)} placeholder="/categoria/x" />
            <Field label="Placement" value={form.placement} onChange={(v) => set("placement", v)} placeholder="home_hero | home_strip | category_top" />
            <div>
              <Label>Sort order</Label>
              <Input className="mt-1.5" type="number" value={form.sort_order}
                onChange={(e) => set("sort_order", Number(e.target.value) || 0)} />
            </div>
            <div>
              <Label>Inicia em</Label>
              <Input className="mt-1.5" type="datetime-local" value={form.starts_at}
                onChange={(e) => set("starts_at", e.target.value)} />
            </div>
            <div>
              <Label>Termina em</Label>
              <Input className="mt-1.5" type="datetime-local" value={form.ends_at}
                onChange={(e) => set("ends_at", e.target.value)} />
            </div>
            <div className="md:col-span-2 flex items-center gap-2">
              <Checkbox checked={form.active} onCheckedChange={(v) => set("active", Boolean(v))} />
              <span className="text-sm">Ativo</span>
            </div>

            <div className="md:col-span-2 space-y-2 border-t pt-4">
              <Label>Imagem desktop</Label>
              {form.desktop_bucket && form.desktop_path && (
                <p className="text-xs text-muted-foreground">Atual: <code>{form.desktop_bucket}/{form.desktop_path}</code></p>
              )}
              <FileUploader bucket="banners" prefix="desktop" accept="image/*" label="Enviar desktop"
                onUploaded={(r) => {
                  set("desktop_bucket", r.bucket); set("desktop_path", r.path);
                  set("desktop_filename", r.filename); set("desktop_mime_type", r.mime_type);
                  set("desktop_size", r.size);
                }} />
              <Field label="Alt desktop" value={form.desktop_alt} onChange={(v) => set("desktop_alt", v)} />
            </div>

            <div className="md:col-span-2 space-y-2 border-t pt-4">
              <Label>Imagem mobile</Label>
              {form.mobile_bucket && form.mobile_path && (
                <p className="text-xs text-muted-foreground">Atual: <code>{form.mobile_bucket}/{form.mobile_path}</code></p>
              )}
              <FileUploader bucket="banners" prefix="mobile" accept="image/*" label="Enviar mobile"
                onUploaded={(r) => {
                  set("mobile_bucket", r.bucket); set("mobile_path", r.path);
                  set("mobile_filename", r.filename); set("mobile_mime_type", r.mime_type);
                  set("mobile_size", r.size);
                }} />
              <Field label="Alt mobile" value={form.mobile_alt} onChange={(v) => set("mobile_alt", v)} />
            </div>

            <div className="md:col-span-2">
              <Button type="submit" disabled={create.isPending || update.isPending}>
                {editing ? "Salvar alterações" : "Criar banner"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Banners cadastrados</CardTitle></CardHeader>
        <CardContent>
          {list.isLoading ? <p className="text-sm text-muted-foreground">Carregando…</p>
            : (list.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">Nenhum banner.</p>
            : (
              <ul className="divide-y">
                {(list.data ?? []).map((b) => (
                  <li key={b.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-medium text-sm">{b.title ?? "(sem título)"}</div>
                      <div className="text-xs text-muted-foreground">{b.placement} · ordem {b.sort_order}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={b.active ? "default" : "outline"}>{b.active ? "Ativo" : "Inativo"}</Badge>
                      <Button size="sm" variant="outline" onClick={() => update.mutate({ id: b.id, patch: { active: !b.active } })}>
                        {b.active ? "Desativar" : "Ativar"}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditing(b)}>Editar</Button>
                      <Button size="sm" variant="destructive" onClick={() => {
                        if (confirm(`Excluir banner?`)) remove.mutate(b.id);
                      }}>Excluir</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input className="mt-1.5" type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}
