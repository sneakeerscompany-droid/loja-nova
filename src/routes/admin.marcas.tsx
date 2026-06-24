import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import { useBrands, useCreateBrand, useUpdateBrand, useDeleteBrand } from "@/hooks/useBrands";
import type { Brand } from "@/types/brand";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { FileUploader } from "@/components/admin/FileUploader";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/admin/marcas")({
  component: MarcasPage,
});

type FormState = {
  name: string;
  slug: string;
  description: string;
  active: boolean;
  logo_bucket: string | null;
  logo_path: string | null;
  logo_filename: string | null;
  logo_mime_type: string | null;
  logo_size: number | null;
  logo_alt: string;
};

const empty = (): FormState => ({
  name: "", slug: "", description: "", active: true,
  logo_bucket: null, logo_path: null, logo_filename: null,
  logo_mime_type: null, logo_size: null, logo_alt: "",
});

function slugify(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function MarcasPage() {
  const list = useBrands();
  const create = useCreateBrand();
  const update = useUpdateBrand();
  const remove = useDeleteBrand();

  const [editing, setEditing] = useState<Brand | null>(null);
  const [form, setForm] = useState<FormState>(empty());

  useEffect(() => {
    if (editing) {
      setForm({
        name: editing.name, slug: editing.slug,
        description: editing.description ?? "", active: editing.active,
        logo_bucket: editing.logo_bucket, logo_path: editing.logo_path,
        logo_filename: editing.logo_filename, logo_mime_type: editing.logo_mime_type,
        logo_size: editing.logo_size, logo_alt: editing.logo_alt ?? "",
      });
    } else setForm(empty());
  }, [editing]);

  function set<K extends keyof FormState>(k: K, v: FormState[K]) { setForm((f) => ({ ...f, [k]: v })); }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const payload: Partial<Brand> & { name: string; slug: string } = {
      name: form.name,
      slug: form.slug || slugify(form.name),
      description: form.description || null,
      active: form.active,
      logo_bucket: form.logo_bucket,
      logo_path: form.logo_path,
      logo_filename: form.logo_filename,
      logo_mime_type: form.logo_mime_type,
      logo_size: form.logo_size,
      logo_alt: form.logo_alt || null,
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
          <h1 className="text-2xl font-semibold">Marcas</h1>
          <p className="text-sm text-muted-foreground">Cadastre as marcas vendidas.</p>
        </div>
        {editing && <Button variant="outline" onClick={() => setEditing(null)}>Nova marca</Button>}
      </header>

      <Card>
        <CardHeader><CardTitle>{editing ? `Editar: ${editing.name}` : "Nova marca"}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Nome" value={form.name} onChange={(v) => set("name", v)} />
            <Field label="Slug" value={form.slug} onChange={(v) => set("slug", v)} placeholder="auto" />
            <div className="md:col-span-2">
              <Label>Descrição</Label>
              <textarea
                className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm" rows={3}
                value={form.description} onChange={(e) => set("description", e.target.value)}
              />
            </div>
            <div className="md:col-span-2 flex items-center gap-2">
              <Checkbox checked={form.active} onCheckedChange={(v) => set("active", Boolean(v))} />
              <span className="text-sm">Ativa</span>
            </div>
            <div className="md:col-span-2 space-y-2">
              <Label>Logo</Label>
              {form.logo_bucket && form.logo_path && (
                <p className="text-xs text-muted-foreground">Atual: <code>{form.logo_bucket}/{form.logo_path}</code></p>
              )}
              <FileUploader
                bucket="brand-logos" prefix="brands" accept="image/*" label="Enviar logo"
                onUploaded={(r) => {
                  set("logo_bucket", r.bucket); set("logo_path", r.path);
                  set("logo_filename", r.filename); set("logo_mime_type", r.mime_type); set("logo_size", r.size);
                }}
              />
              <Field label="Alt text" value={form.logo_alt} onChange={(v) => set("logo_alt", v)} />
            </div>
            <div className="md:col-span-2">
              <Button type="submit" disabled={create.isPending || update.isPending}>
                {editing ? "Salvar alterações" : "Criar marca"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Marcas cadastradas</CardTitle></CardHeader>
        <CardContent>
          {list.isLoading ? <p className="text-sm text-muted-foreground">Carregando…</p>
            : (list.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma marca.</p>
            : (
              <ul className="divide-y">
                {(list.data ?? []).map((b) => (
                  <li key={b.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-medium text-sm">{b.name}</div>
                      <div className="text-xs text-muted-foreground">/{b.slug}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={b.active ? "default" : "outline"}>{b.active ? "Ativa" : "Inativa"}</Badge>
                      <Button size="sm" variant="outline" onClick={() => update.mutate({ id: b.id, patch: { active: !b.active } })}>
                        {b.active ? "Desativar" : "Ativar"}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditing(b)}>Editar</Button>
                      <Button size="sm" variant="destructive" onClick={() => {
                        if (confirm(`Excluir "${b.name}"?`)) remove.mutate(b.id);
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
