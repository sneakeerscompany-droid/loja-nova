import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import {
  useCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from "@/hooks/useCategories";
import type { Category } from "@/types/category";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { FileUploader } from "@/components/admin/FileUploader";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/admin/categorias")({
  component: CategoriasPage,
});

type FormState = {
  name: string;
  slug: string;
  description: string;
  parent_id: string;
  active: boolean;
  sort_order: number;
  image_bucket: string | null;
  image_path: string | null;
  image_filename: string | null;
  image_mime_type: string | null;
  image_size: number | null;
  image_alt: string;
};

const emptyForm = (): FormState => ({
  name: "", slug: "", description: "", parent_id: "",
  active: true, sort_order: 0,
  image_bucket: null, image_path: null, image_filename: null,
  image_mime_type: null, image_size: null, image_alt: "",
});

function slugify(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function CategoriasPage() {
  const list = useCategories();
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const remove = useDeleteCategory();

  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());

  useEffect(() => {
    if (editing) {
      setForm({
        name: editing.name, slug: editing.slug,
        description: editing.description ?? "",
        parent_id: editing.parent_id ?? "",
        active: editing.active, sort_order: editing.sort_order,
        image_bucket: editing.image_bucket, image_path: editing.image_path,
        image_filename: editing.image_filename, image_mime_type: editing.image_mime_type,
        image_size: editing.image_size, image_alt: editing.image_alt ?? "",
      });
    } else {
      setForm(emptyForm());
    }
  }, [editing]);

  function set<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const payload: Partial<Category> & { name: string; slug: string } = {
      name: form.name,
      slug: form.slug || slugify(form.name),
      description: form.description || null,
      parent_id: form.parent_id || null,
      active: form.active,
      sort_order: form.sort_order,
      image_bucket: form.image_bucket,
      image_path: form.image_path,
      image_filename: form.image_filename,
      image_mime_type: form.image_mime_type,
      image_size: form.image_size,
      image_alt: form.image_alt || null,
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
          <h1 className="text-2xl font-semibold">Categorias</h1>
          <p className="text-sm text-muted-foreground">Organize o catálogo em árvore.</p>
        </div>
        {editing && <Button variant="outline" onClick={() => setEditing(null)}>Nova categoria</Button>}
      </header>

      <Card>
        <CardHeader><CardTitle>{editing ? `Editar: ${editing.name}` : "Nova categoria"}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Nome" value={form.name} onChange={(v) => set("name", v)} />
            <Field label="Slug" value={form.slug} onChange={(v) => set("slug", v)} placeholder="auto" />
            <div className="md:col-span-2">
              <Label>Descrição</Label>
              <textarea
                className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm"
                rows={3}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </div>
            <div>
              <Label>Categoria pai</Label>
              <select
                className="mt-1.5 w-full h-9 rounded-md border bg-background px-3 text-sm"
                value={form.parent_id}
                onChange={(e) => set("parent_id", e.target.value)}
              >
                <option value="">— Nenhuma —</option>
                {(list.data ?? []).filter((c) => c.id !== editing?.id).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <Field label="Sort order" type="number" value={String(form.sort_order)} onChange={(v) => set("sort_order", Number(v) || 0)} />
            <div className="md:col-span-2 flex items-center gap-2">
              <Checkbox checked={form.active} onCheckedChange={(v) => set("active", Boolean(v))} />
              <span className="text-sm">Ativa</span>
            </div>

            <div className="md:col-span-2 space-y-2">
              <Label>Imagem</Label>
              {form.image_bucket && form.image_path && (
                <p className="text-xs text-muted-foreground">
                  Atual: <code>{form.image_bucket}/{form.image_path}</code>
                </p>
              )}
              <FileUploader
                bucket="category-images"
                prefix="categories"
                accept="image/*"
                label="Enviar imagem"
                onUploaded={(r) => {
                  set("image_bucket", r.bucket);
                  set("image_path", r.path);
                  set("image_filename", r.filename);
                  set("image_mime_type", r.mime_type);
                  set("image_size", r.size);
                }}
              />
              <Field label="Alt text" value={form.image_alt} onChange={(v) => set("image_alt", v)} />
            </div>

            <div className="md:col-span-2 flex gap-2">
              <Button type="submit" disabled={create.isPending || update.isPending}>
                {editing ? "Salvar alterações" : "Criar categoria"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Categorias cadastradas</CardTitle></CardHeader>
        <CardContent>
          {list.isLoading ? <p className="text-sm text-muted-foreground">Carregando…</p>
            : (list.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma categoria.</p>
            : (
              <ul className="divide-y">
                {(list.data ?? []).map((c) => (
                  <li key={c.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-medium text-sm">{c.name}</div>
                      <div className="text-xs text-muted-foreground">/{c.slug} · ordem {c.sort_order}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={c.active ? "default" : "outline"}>{c.active ? "Ativa" : "Inativa"}</Badge>
                      <Button size="sm" variant="outline" onClick={() => update.mutate({ id: c.id, patch: { active: !c.active } })}>
                        {c.active ? "Desativar" : "Ativar"}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditing(c)}>Editar</Button>
                      <Button size="sm" variant="destructive" onClick={() => {
                        if (confirm(`Excluir "${c.name}"?`)) remove.mutate(c.id);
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
