import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import { usePages, useCreatePage, useUpdatePage, useDeletePage } from "@/hooks/usePages";
import type { Page } from "@/types/page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileUploader } from "@/components/admin/FileUploader";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/admin/paginas")({
  component: PaginasPage,
});

const DEFAULT_PAGES = [
  { title: "Quem Somos", slug: "quem-somos" },
  { title: "Política de Privacidade", slug: "politica-de-privacidade" },
  { title: "Trocas e Devoluções", slug: "trocas-e-devolucoes" },
  { title: "Entregas", slug: "entregas" },
  { title: "Termos de Uso", slug: "termos-de-uso" },
];

type FormState = {
  title: string;
  slug: string;
  content: string;
  published: boolean;
  seo_title: string;
  seo_description: string;
  og_bucket: string | null;
  og_path: string | null;
  og_filename: string | null;
  og_mime_type: string | null;
  og_size: number | null;
  og_alt: string;
};

const empty = (): FormState => ({
  title: "", slug: "", content: "", published: false,
  seo_title: "", seo_description: "",
  og_bucket: null, og_path: null, og_filename: null,
  og_mime_type: null, og_size: null, og_alt: "",
});

function slugify(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function PaginasPage() {
  const list = usePages();
  const create = useCreatePage();
  const update = useUpdatePage();
  const remove = useDeletePage();

  const [editing, setEditing] = useState<Page | null>(null);
  const [form, setForm] = useState<FormState>(empty());

  useEffect(() => {
    if (editing) {
      setForm({
        title: editing.title, slug: editing.slug,
        content: editing.content ?? "", published: editing.published,
        seo_title: editing.seo_title ?? "", seo_description: editing.seo_description ?? "",
        og_bucket: editing.og_bucket, og_path: editing.og_path,
        og_filename: editing.og_filename, og_mime_type: editing.og_mime_type,
        og_size: editing.og_size, og_alt: editing.og_alt ?? "",
      });
    } else setForm(empty());
  }, [editing]);

  function set<K extends keyof FormState>(k: K, v: FormState[K]) { setForm((f) => ({ ...f, [k]: v })); }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const slug = form.slug || slugify(form.title);
    const payload = {
      title: form.title, slug,
      content: form.content || null,
      published: form.published,
      seo_title: form.seo_title || null,
      seo_description: form.seo_description || null,
      og_bucket: form.og_bucket,
      og_path: form.og_path,
      og_filename: form.og_filename,
      og_mime_type: form.og_mime_type,
      og_size: form.og_size,
      og_alt: form.og_alt || null,
    };
    const opts = {
      onSuccess: () => { toast({ title: "Salvo" }); setEditing(null); },
      onError: (err: unknown) => toast({ title: "Erro", description: String(err), variant: "destructive" as const }),
    };
    if (editing) update.mutate({ id: editing.id, patch: payload }, opts);
    else create.mutate(payload, opts);
  }

  function seedDefaults() {
    const existing = new Set((list.data ?? []).map((p) => p.slug));
    const missing = DEFAULT_PAGES.filter((p) => !existing.has(p.slug));
    if (missing.length === 0) { toast({ title: "Todas as páginas padrão já existem" }); return; }
    Promise.all(missing.map((p) =>
      create.mutateAsync({ title: p.title, slug: p.slug, published: false })
    )).then(() => toast({ title: `Criadas ${missing.length} páginas padrão` }))
      .catch((err) => toast({ title: "Erro", description: String(err), variant: "destructive" }));
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Páginas</h1>
          <p className="text-sm text-muted-foreground">Páginas institucionais e estáticas.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={seedDefaults}>Criar páginas padrão</Button>
          {editing && <Button variant="outline" onClick={() => setEditing(null)}>Nova página</Button>}
        </div>
      </header>

      <Card>
        <CardHeader><CardTitle>{editing ? `Editar: ${editing.title}` : "Nova página"}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Título" value={form.title} onChange={(v) => set("title", v)} />
            <Field label="Slug" value={form.slug} onChange={(v) => set("slug", v)} placeholder="auto" />
            <div className="md:col-span-2">
              <Label>Conteúdo</Label>
              <textarea
                className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm font-mono"
                rows={10} value={form.content} onChange={(e) => set("content", e.target.value)}
                placeholder="Markdown ou HTML"
              />
            </div>
            <Field label="SEO title" value={form.seo_title} onChange={(v) => set("seo_title", v)} />
            <div>
              <Label>SEO description</Label>
              <textarea className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm"
                rows={2} value={form.seo_description} onChange={(e) => set("seo_description", e.target.value)} />
            </div>

            <div className="md:col-span-2 space-y-2 border-t pt-4">
              <Label>Imagem Open Graph</Label>
              {form.og_bucket && form.og_path && (
                <p className="text-xs text-muted-foreground">Atual: <code>{form.og_bucket}/{form.og_path}</code></p>
              )}
              <FileUploader bucket="store-assets" prefix="og" accept="image/*" label="Enviar OG"
                onUploaded={(r) => {
                  set("og_bucket", r.bucket); set("og_path", r.path);
                  set("og_filename", r.filename); set("og_mime_type", r.mime_type);
                  set("og_size", r.size);
                }} />
              <Field label="Alt OG" value={form.og_alt} onChange={(v) => set("og_alt", v)} />
            </div>

            <div className="md:col-span-2 flex items-center gap-2">
              <Button type="submit" disabled={create.isPending || update.isPending}>
                {editing ? "Salvar alterações" : "Criar página"}
              </Button>
              {editing && (
                <Button type="button" variant="outline"
                  onClick={() => update.mutate({ id: editing.id, patch: { published: !editing.published } },
                    { onSuccess: () => toast({ title: editing.published ? "Despublicada" : "Publicada" }) })}>
                  {editing.published ? "Despublicar" : "Publicar"}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Páginas cadastradas</CardTitle></CardHeader>
        <CardContent>
          {list.isLoading ? <p className="text-sm text-muted-foreground">Carregando…</p>
            : (list.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma página.</p>
            : (
              <ul className="divide-y">
                {(list.data ?? []).map((p) => (
                  <li key={p.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-medium text-sm">{p.title}</div>
                      <div className="text-xs text-muted-foreground">/{p.slug}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={p.published ? "default" : "outline"}>{p.published ? "Publicada" : "Rascunho"}</Badge>
                      <Button size="sm" variant="outline" onClick={() => update.mutate({ id: p.id, patch: { published: !p.published } })}>
                        {p.published ? "Despublicar" : "Publicar"}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditing(p)}>Editar</Button>
                      <Button size="sm" variant="destructive" onClick={() => {
                        if (confirm(`Excluir "${p.title}"?`)) remove.mutate(p.id);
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
