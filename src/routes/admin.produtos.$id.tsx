import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import {
  useProduct, useUpdateProduct,
  useProductImages, useAddProductImage, useRemoveProductImage, useSetMainProductImage,
  useProductVideos, useAddProductVideo, useRemoveProductVideo, useSetMainProductVideo,
  useProductVariations, useCreateVariation, useDeleteVariation,
  useVariationOptions, useCreateVariationOption, useUpdateVariationOption, useDeleteVariationOption,
} from "@/hooks/useProducts";
import { useCategories } from "@/hooks/useCategories";
import { useBrands } from "@/hooks/useBrands";
import { useInventory, useRecordMovement } from "@/hooks/useInventory";
import type { Product } from "@/types/product";
import type { VariationType, ProductVariation } from "@/types/product_variation";
import type { InventoryReason } from "@/types/inventory";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { FileUploader } from "@/components/admin/FileUploader";
import { toast } from "@/lib/toast";
import { resolveMediaUrl } from "@/utils/media";

export const Route = createFileRoute("/admin/produtos/$id")({
  component: ProdutoEditPage,
});

const VARIATION_TYPES: VariationType[] = ["color", "size", "voltage", "material", "custom"];
const REASONS: InventoryReason[] = ["sale", "restock", "adjustment", "return", "cancel"];

function ProdutoEditPage() {
  const { id } = Route.useParams();
  const product = useProduct(id);

  if (product.isLoading) return <p className="text-sm text-muted-foreground">Carregando…</p>;
  if (!product.data) return (
    <div className="space-y-3">
      <p>Produto não encontrado.</p>
      <Link to="/admin/produtos"><Button variant="outline">Voltar</Button></Link>
    </div>
  );

  return (
    <div className="space-y-6 max-w-5xl">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{product.data.name}</h1>
          <p className="text-sm text-muted-foreground">/{product.data.slug}</p>
        </div>
        <Link to="/admin/produtos"><Button variant="outline">Voltar</Button></Link>
      </header>

      <FieldsCard product={product.data} />
      <MediaCard productId={id} />
      <VariationsCard productId={id} />
      <StockCard productId={id} currentStock={product.data.stock} />
    </div>
  );
}

// ---------- Campos ----------
function FieldsCard({ product }: { product: Product }) {
  const update = useUpdateProduct();
  const categories = useCategories();
  const brands = useBrands();

  type F = Omit<Product, "id" | "created_at" | "updated_at" | "metadata"> & { metadata?: Record<string, unknown> };
  const [form, setForm] = useState<F>(product);

  useEffect(() => { setForm(product); }, [product]);
  function set<K extends keyof F>(k: K, v: F[K]) { setForm((f) => ({ ...f, [k]: v })); }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    update.mutate({ id: product.id, patch: form as Partial<Product> }, {
      onSuccess: () => toast({ title: "Produto salvo" }),
      onError: (err) => toast({ title: "Erro", description: String(err), variant: "destructive" }),
    });
  }

  const num = (v: number | null) => (v === null ? "" : String(v));
  const toNum = (v: string): number => (v === "" ? 0 : Number(v));
  const toNullNum = (v: string): number | null => (v === "" ? null : Number(v));

  return (
    <Card>
      <CardHeader><CardTitle>Dados do produto</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Nome" value={form.name} onChange={(v) => set("name", v)} />
          <Field label="Slug" value={form.slug} onChange={(v) => set("slug", v)} />
          <Field label="SKU" value={form.sku ?? ""} onChange={(v) => set("sku", v || null)} />
          <Field label="Preço (R$)" type="number" value={String(form.price)} onChange={(v) => set("price", toNum(v))} />
          <Field label="Preço promocional" type="number" value={num(form.sale_price)} onChange={(v) => set("sale_price", toNullNum(v))} />
          <Field label="Preço comparativo" type="number" value={num(form.compare_price)} onChange={(v) => set("compare_price", toNullNum(v))} />
          <Field label="Estoque" type="number" value={String(form.stock)} onChange={(v) => set("stock", toNum(v))} />
          <Field label="Estoque mínimo" type="number" value={String(form.min_stock)} onChange={(v) => set("min_stock", toNum(v))} />
          <Field label="Peso (kg)" type="number" value={num(form.weight)} onChange={(v) => set("weight", toNullNum(v))} />
          <Field label="Altura (cm)" type="number" value={num(form.height)} onChange={(v) => set("height", toNullNum(v))} />
          <Field label="Largura (cm)" type="number" value={num(form.width)} onChange={(v) => set("width", toNullNum(v))} />
          <Field label="Comprimento (cm)" type="number" value={num(form.length)} onChange={(v) => set("length", toNullNum(v))} />

          <div>
            <Label>Categoria</Label>
            <select className="mt-1.5 w-full h-9 rounded-md border bg-background px-3 text-sm"
              value={form.category_id ?? ""} onChange={(e) => set("category_id", e.target.value || null)}>
              <option value="">— Nenhuma —</option>
              {(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <Label>Marca</Label>
            <select className="mt-1.5 w-full h-9 rounded-md border bg-background px-3 text-sm"
              value={form.brand_id ?? ""} onChange={(e) => set("brand_id", e.target.value || null)}>
              <option value="">— Nenhuma —</option>
              {(brands.data ?? []).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>

          <div className="md:col-span-2">
            <Label>Descrição curta</Label>
            <textarea className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm" rows={2}
              value={form.short_description ?? ""}
              onChange={(e) => set("short_description", e.target.value || null)} />
          </div>
          <div className="md:col-span-2">
            <Label>Descrição</Label>
            <textarea className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm" rows={5}
              value={form.description ?? ""}
              onChange={(e) => set("description", e.target.value || null)} />
          </div>

          <Field label="SEO Title" value={form.seo_title ?? ""} onChange={(v) => set("seo_title", v || null)} />
          <Field label="SEO Description" value={form.seo_description ?? ""} onChange={(v) => set("seo_description", v || null)} />

          <div className="md:col-span-2 flex flex-wrap gap-4">
            <Toggle label="Ativo" checked={form.active} onChange={(v) => set("active", v)} />
            <Toggle label="Destaque" checked={form.featured} onChange={(v) => set("featured", v)} />
            <Toggle label="Novo produto" checked={form.new_product} onChange={(v) => set("new_product", v)} />
          </div>

          <div className="md:col-span-2">
            <Button type="submit" disabled={update.isPending}>{update.isPending ? "Salvando…" : "Salvar"}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

// ---------- Mídia ----------
function MediaCard({ productId }: { productId: string }) {
  const images = useProductImages(productId);
  const videos = useProductVideos(productId);
  const addImg = useAddProductImage();
  const setMainImg = useSetMainProductImage();
  const rmImg = useRemoveProductImage();
  const addVid = useAddProductVideo();
  const setMainVid = useSetMainProductVideo();
  const rmVid = useRemoveProductVideo();

  return (
    <Card>
      <CardHeader><CardTitle>Mídia</CardTitle></CardHeader>
      <CardContent className="space-y-6">
        <section className="space-y-3">
          <h3 className="text-sm font-medium">Imagens</h3>
          <FileUploader
            bucket="product-images" prefix={`products/${productId}`} accept="image/*" label="Adicionar imagem"
            onUploaded={(r) => addImg.mutate({
              product_id: productId, bucket: r.bucket, path: r.path,
              filename: r.filename, mime_type: r.mime_type, size: r.size,
              alt_text: null, sort_order: (images.data?.length ?? 0),
              is_main: (images.data?.length ?? 0) === 0,
            })}
          />
          <ul className="divide-y">
            {(images.data ?? []).map((img) => (
              <li key={img.id} className="flex items-center justify-between py-2 text-sm">
                <div className="flex min-w-0 items-center gap-3">
                  <AdminImageThumb
                    url={resolveMediaUrl(img.bucket, img.path)}
                    alt={img.alt_text ?? img.filename ?? "Imagem do produto"}
                    onRemove={() => rmImg.mutate({ id: img.id, productId })}
                  />
                  <div className="min-w-0">
                  <div className="truncate">{img.filename ?? img.path}</div>
                  <div className="text-xs text-muted-foreground truncate"><code>{img.bucket}/{img.path}</code></div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {img.is_main && <Badge>Principal</Badge>}
                  {!img.is_main && (
                    <Button size="sm" variant="outline"
                      onClick={() => setMainImg.mutate({ productId, imageId: img.id })}>
                      Tornar principal
                    </Button>
                  )}
                  <Button size="sm" variant="destructive"
                    onClick={() => rmImg.mutate({ id: img.id, productId })}>Excluir</Button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-medium">Vídeos</h3>
          <FileUploader
            bucket="product-images" prefix={`products/${productId}/videos`} accept="video/*" label="Adicionar vídeo"
            onUploaded={(r) => addVid.mutate({
              product_id: productId, bucket: r.bucket, path: r.path,
              filename: r.filename, mime_type: r.mime_type, size: r.size,
              alt_text: null, sort_order: (videos.data?.length ?? 0),
              is_main: (videos.data?.length ?? 0) === 0,
            })}
          />
          <ul className="divide-y">
            {(videos.data ?? []).map((v) => (
              <li key={v.id} className="flex items-center justify-between py-2 text-sm">
                <div className="min-w-0">
                  <div className="truncate">{v.filename ?? v.path}</div>
                  <div className="text-xs text-muted-foreground truncate"><code>{v.bucket}/{v.path}</code></div>
                </div>
                <div className="flex items-center gap-2">
                  {v.is_main && <Badge>Principal</Badge>}
                  {!v.is_main && (
                    <Button size="sm" variant="outline"
                      onClick={() => setMainVid.mutate({ productId, videoId: v.id })}>
                      Tornar principal
                    </Button>
                  )}
                  <Button size="sm" variant="destructive"
                    onClick={() => rmVid.mutate({ id: v.id, productId })}>Excluir</Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </CardContent>
    </Card>
  );
}

function AdminImageThumb({
  url,
  alt,
  onRemove,
}: {
  url: string | null;
  alt: string;
  onRemove: () => void;
}) {
  const [failed, setFailed] = useState(!url);

  if (failed || !url) {
    return (
      <div className="flex h-20 w-40 shrink-0 flex-col items-center justify-center gap-1 rounded border bg-muted p-2 text-center">
        <span className="text-[10px] font-medium leading-tight text-destructive">Imagem não encontrada</span>
        <Button type="button" size="sm" variant="destructive" className="h-auto whitespace-normal px-2 py-1 text-[10px] leading-tight" onClick={onRemove}>
          Remover registro quebrado
        </Button>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      className="h-16 w-16 shrink-0 rounded object-cover"
      onError={() => setFailed(true)}
    />
  );
}

// ---------- Variações ----------
function VariationsCard({ productId }: { productId: string }) {
  const variations = useProductVariations(productId);
  const create = useCreateVariation();
  const remove = useDeleteVariation();

  const [name, setName] = useState("");
  const [type, setType] = useState<VariationType>("color");

  function onAdd() {
    if (!name.trim()) return;
    create.mutate(
      { product_id: productId, name: name.trim(), type, sort_order: variations.data?.length ?? 0 },
      { onSuccess: () => { setName(""); toast({ title: "Variação criada" }); } },
    );
  }

  return (
    <Card>
      <CardHeader><CardTitle>Variações</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[200px]">
            <Label>Nome</Label>
            <Input className="mt-1.5" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Cor" />
          </div>
          <div>
            <Label>Tipo</Label>
            <select className="mt-1.5 w-full h-9 rounded-md border bg-background px-3 text-sm"
              value={type} onChange={(e) => setType(e.target.value as VariationType)}>
              {VARIATION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <Button onClick={onAdd}>Adicionar variação</Button>
        </div>

        {(variations.data ?? []).map((v) => (
          <VariationBlock
            key={v.id}
            variation={v}
            onDelete={() => {
              if (confirm(`Excluir variação "${v.name}"?`)) remove.mutate({ id: v.id, productId });
            }}
          />
        ))}
      </CardContent>
    </Card>
  );
}

function VariationBlock({ variation, onDelete }: { variation: ProductVariation; onDelete: () => void }) {
  const options = useVariationOptions(variation.id);
  const create = useCreateVariationOption();
  const update = useUpdateVariationOption();
  const remove = useDeleteVariationOption();

  const [form, setForm] = useState({ label: "", value: "", sku: "", price_delta: 0, stock: 0 });

  function onAdd() {
    if (!form.label.trim()) return;
    create.mutate({
      variation_id: variation.id,
      label: form.label.trim(),
      value: form.value || null,
      sku: form.sku || null,
      price_delta: form.price_delta,
      stock: form.stock,
      active: true,
      sort_order: options.data?.length ?? 0,
    }, {
      onSuccess: () => setForm({ label: "", value: "", sku: "", price_delta: 0, stock: 0 }),
    });
  }

  return (
    <div className="border rounded-md p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-medium text-sm">{variation.name}</div>
          <div className="text-xs text-muted-foreground">{variation.type}</div>
        </div>
        <Button size="sm" variant="destructive" onClick={onDelete}>Excluir variação</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        <Input placeholder="Label" value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} />
        <Input placeholder="Value" value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} />
        <Input placeholder="SKU" value={form.sku} onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))} />
        <Input placeholder="±Preço" type="number" value={String(form.price_delta)}
          onChange={(e) => setForm((f) => ({ ...f, price_delta: Number(e.target.value) || 0 }))} />
        <Input placeholder="Estoque" type="number" value={String(form.stock)}
          onChange={(e) => setForm((f) => ({ ...f, stock: Number(e.target.value) || 0 }))} />
      </div>
      <Button size="sm" onClick={onAdd}>Adicionar opção</Button>

      <ul className="divide-y">
        {(options.data ?? []).map((o) => (
          <li key={o.id} className="flex items-center justify-between py-2 text-sm gap-2">
            <div className="min-w-0">
              <div className="truncate">{o.label} {o.value && <span className="text-muted-foreground">· {o.value}</span>}</div>
              <div className="text-xs text-muted-foreground truncate">
                SKU {o.sku ?? "—"} · Δ R$ {Number(o.price_delta).toFixed(2)} · estoque {o.stock}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={o.active ? "default" : "outline"}>{o.active ? "Ativa" : "Inativa"}</Badge>
              <Button size="sm" variant="outline"
                onClick={() => update.mutate({ id: o.id, patch: { active: !o.active } })}>
                {o.active ? "Desativar" : "Ativar"}
              </Button>
              <Button size="sm" variant="destructive"
                onClick={() => remove.mutate({ id: o.id, variationId: variation.id })}>
                Excluir
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Estoque ----------
function StockCard({ productId, currentStock }: { productId: string; currentStock: number }) {
  const movements = useInventory({ productId, limit: 20 });
  const record = useRecordMovement();
  const [qty, setQty] = useState(0);
  const [reason, setReason] = useState<InventoryReason>("restock");
  const [note, setNote] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (qty === 0) {
      toast({ title: "Quantidade inválida", description: "Use positivo para entrada, negativo para saída.", variant: "destructive" });
      return;
    }
    record.mutate(
      { product_id: productId, qty_delta: qty, reason, note: note || null },
      {
        onSuccess: () => { toast({ title: "Movimento registrado" }); setQty(0); setNote(""); },
        onError: (err) => toast({ title: "Erro", description: String(err), variant: "destructive" }),
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Estoque <span className="text-sm font-normal text-muted-foreground">— atual {currentStock}</span></CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
          <div>
            <Label>Quantidade (±)</Label>
            <Input type="number" value={String(qty)} onChange={(e) => setQty(Number(e.target.value) || 0)} />
          </div>
          <div>
            <Label>Motivo</Label>
            <select className="mt-1.5 w-full h-9 rounded-md border bg-background px-3 text-sm"
              value={reason} onChange={(e) => setReason(e.target.value as InventoryReason)}>
              {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <Label>Observação</Label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="opcional" />
          </div>
          <div className="md:col-span-4">
            <Button type="submit" disabled={record.isPending}>Registrar movimento</Button>
          </div>
        </form>

        <div>
          <h3 className="text-sm font-medium mb-2">Últimas movimentações</h3>
          {movements.isLoading ? <p className="text-sm text-muted-foreground">Carregando…</p>
            : (movements.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">Sem movimentos.</p>
            : (
              <ul className="divide-y">
                {(movements.data ?? []).map((m) => (
                  <li key={m.id} className="flex items-center justify-between py-2 text-sm">
                    <div>
                      <div className="font-medium">{m.qty_delta > 0 ? "+" : ""}{m.qty_delta} · {m.reason}</div>
                      <div className="text-xs text-muted-foreground">{m.created_at}{m.note ? ` · ${m.note}` : ""}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
        </div>
      </CardContent>
    </Card>
  );
}

// ---------- Helpers ----------
function Field({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input className="mt-1.5" type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(Boolean(v))} />
      <span>{label}</span>
    </label>
  );
}
