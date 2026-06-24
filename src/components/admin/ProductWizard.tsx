import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";


import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { FileUploader } from "@/components/admin/FileUploader";
import { useCategories } from "@/hooks/useCategories";
import { useBrands } from "@/hooks/useBrands";
import {
  useProduct,
  useCreateProduct,
  useUpdateProduct,
  useProductImages,
  useAddProductImage,
  useSetMainProductImage,
  useRemoveProductImage,
  useProductVariations,
  useCreateVariation,
  useDeleteVariation,
  useVariationOptions,
  useCreateVariationOption,
  useDeleteVariationOption,
  useProductVariants,
  useVariantOptionLinks,
  useCreateProductVariant,
  useUpdateProductVariant,
  useDeleteProductVariant,
  useSetVariantOptions,
} from "@/hooks/useProducts";
import * as productsService from "@/services/products.service";
import { resolveMediaUrl } from "@/utils/media";
import { toast } from "@/lib/toast";
import type { Product } from "@/types/product";
import type { VariationType, ProductVariationOption } from "@/types/product_variation";
import { Trash2, Star, ArrowUp, ArrowDown, CheckCircle2, Wand2 } from "lucide-react";


interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** Se informado, abre direto em modo edição neste produto. */
  productId?: string | null;
  onDone?: (productId: string) => void;
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const STEPS = ["Básicas", "Preços", "Imagens", "Estoque", "Variações", "SEO", "Revisão"];

export function ProductWizard({ open, onOpenChange, productId: initialId, onDone }: Props) {
  const [step, setStep] = useState(0);
  const [productId, setProductId] = useState<string | null>(initialId ?? null);

  useEffect(() => {
    if (open) {
      setStep(0);
      setProductId(initialId ?? null);
    }
  }, [open, initialId]);

  const isLast = step === STEPS.length - 1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {initialId ? "Editar produto guiado" : "Criar produto completo"}
          </DialogTitle>
          <DialogDescription>
            Etapa {step + 1} de {STEPS.length}: <strong>{STEPS[step]}</strong>
          </DialogDescription>
        </DialogHeader>

        {/* Stepper */}
        <div className="flex flex-wrap gap-1 text-xs">
          {STEPS.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => productId && setStep(i)}
              disabled={!productId && i > 0}
              className={`px-2 py-1 rounded ${
                i === step
                  ? "bg-primary text-primary-foreground"
                  : i < step
                    ? "bg-muted text-foreground"
                    : "bg-muted/40 text-muted-foreground"
              } disabled:opacity-50`}
            >
              {i + 1}. {s}
            </button>
          ))}
        </div>

        <div className="py-4">
          {step === 0 && (
            <Step1Basic
              productId={productId}
              onCreated={(id) => {
                setProductId(id);
                setStep(1);
              }}
              onUpdated={() => setStep(1)}
            />
          )}
          {step === 1 && productId && <Step2Pricing productId={productId} />}
          {step === 2 && productId && <Step3Media productId={productId} />}
          {step === 3 && productId && <Step4Stock productId={productId} />}
          {step === 4 && productId && <Step5Variations productId={productId} />}
          {step === 5 && productId && <Step6Seo productId={productId} />}
          {step === 6 && productId && (
            <Step7Review
              productId={productId}
              onPublish={() => {
                onDone?.(productId);
                onOpenChange(false);
              }}
            />
          )}
        </div>

        <DialogFooter className="flex flex-row justify-between gap-2">
          <Button
            variant="outline"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
          >
            Voltar
          </Button>
          {step > 0 && !isLast && (
            <Button
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              disabled={!productId}
            >
              Próximo
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Step 1: Básicas ---------------- */
function Step1Basic({
  productId,
  onCreated,
  onUpdated,
}: {
  productId: string | null;
  onCreated: (id: string) => void;
  onUpdated: () => void;
}) {
  const create = useCreateProduct();
  const update = useUpdateProduct();
  const categories = useCategories();
  const brands = useBrands();
  const productQ = useProduct(productId ?? undefined);

  const [form, setForm] = useState({
    name: "",
    slug: "",
    short_description: "",
    description: "",
    category_id: "",
    brand_id: "",
    active: false,
    featured: false,
    new_product: false,
  });
  const [slugTouched, setSlugTouched] = useState(false);

  // Carrega valores do produto existente quando edita
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  useEffect(() => {
    if (!productId) return;
    if (loadedFor === productId) return;
    const p = productQ.data;
    if (!p) return;
    setForm({
      name: p.name ?? "",
      slug: p.slug ?? "",
      short_description: p.short_description ?? "",
      description: p.description ?? "",
      category_id: p.category_id ?? "",
      brand_id: p.brand_id ?? "",
      active: !!p.active,
      featured: !!p.featured,
      new_product: !!p.new_product,
    });
    setSlugTouched(true);
    setLoadedFor(productId);
  }, [productId, loadedFor, productQ.data]);

  function onSave() {
    if (!form.name.trim()) {
      toast({ title: "Nome obrigatório", variant: "destructive" });
      return;
    }
    const slug = (form.slug || slugify(form.name)).trim();
    if (productId) {
      update.mutate(
        {
          id: productId,
          patch: {
            name: form.name,
            slug,
            short_description: form.short_description || null,
            description: form.description || null,
            category_id: form.category_id || null,
            brand_id: form.brand_id || null,
            active: form.active,
            featured: form.featured,
            new_product: form.new_product,
          },
        },
        {
          onSuccess: () => {
            toast({ title: "Salvo" });
            onUpdated();
          },
          onError: (e) => toast({ title: "Erro", description: String(e), variant: "destructive" }),
        },
      );
    } else {
      create.mutate(
        {
          name: form.name,
          slug,
          price: 0,
          short_description: form.short_description || null,
          description: form.description || null,
          category_id: form.category_id || null,
          brand_id: form.brand_id || null,
          active: form.active,
          featured: form.featured,
          new_product: form.new_product,
        },
        {
          onSuccess: (p) => {
            toast({ title: "Produto criado como rascunho" });
            onCreated(p.id);
          },
          onError: (e) => toast({ title: "Erro", description: String(e), variant: "destructive" }),
        },
      );
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <Label>Nome do produto *</Label>
        <Input
          value={form.name}
          onChange={(e) => {
            const v = e.target.value;
            setForm((f) => ({ ...f, name: v, slug: slugTouched ? f.slug : slugify(v) }));
          }}
          placeholder="Ex: Tênis Runner Pro"
        />
      </div>
      <div>
        <Label>Slug (URL)</Label>
        <Input
          value={form.slug}
          onChange={(e) => {
            setSlugTouched(true);
            setForm((f) => ({ ...f, slug: e.target.value }));
          }}
          placeholder="tenis-runner-pro"
        />
        <p className="text-xs text-muted-foreground mt-1">
          Gerado automaticamente. Aparece na URL: /produto/{form.slug || "..."}
        </p>
      </div>
      <div>
        <Label>Descrição curta</Label>
        <Input
          value={form.short_description}
          onChange={(e) => setForm((f) => ({ ...f, short_description: e.target.value }))}
          placeholder="Uma frase chamativa"
        />
      </div>
      <div>
        <Label>Descrição completa</Label>
        <Textarea
          rows={5}
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder="Detalhes, materiais, benefícios…"
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>Categoria</Label>
          <select
            className="w-full border rounded-md h-9 px-2 bg-background text-sm"
            value={form.category_id}
            onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
          >
            <option value="">Sem categoria</option>
            {(categories.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label>Marca</Label>
          <select
            className="w-full border rounded-md h-9 px-2 bg-background text-sm"
            value={form.brand_id}
            onChange={(e) => setForm((f) => ({ ...f, brand_id: e.target.value }))}
          >
            <option value="">Sem marca</option>
            {(brands.data ?? []).map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2">
          <Checkbox
            checked={form.active}
            onCheckedChange={(v) => setForm((f) => ({ ...f, active: !!v }))}
          />{" "}
          Ativo (visível na loja)
        </label>
        <label className="flex items-center gap-2">
          <Checkbox
            checked={form.featured}
            onCheckedChange={(v) => setForm((f) => ({ ...f, featured: !!v }))}
          />{" "}
          Destaque
        </label>
        <label className="flex items-center gap-2">
          <Checkbox
            checked={form.new_product}
            onCheckedChange={(v) => setForm((f) => ({ ...f, new_product: !!v }))}
          />{" "}
          Novo produto
        </label>
      </div>
      <Button onClick={onSave} disabled={create.isPending || update.isPending}>
        {productId ? "Salvar e avançar" : "Criar rascunho e avançar"}
      </Button>
    </div>
  );
}

/* ---------------- Step 2: Preços ---------------- */
function Step2Pricing({ productId }: { productId: string }) {
  const update = useUpdateProduct();
  const productQ = useProduct(productId);
  const [price, setPrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [comparePrice, setComparePrice] = useState("");
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  useEffect(() => {
    if (loadedFor === productId) return;
    const p = productQ.data;
    if (!p) return;
    setPrice(p.price != null ? String(p.price) : "");
    setSalePrice(p.sale_price != null ? String(p.sale_price) : "");
    setComparePrice(p.compare_price != null ? String(p.compare_price) : "");
    setLoadedFor(productId);
  }, [productId, loadedFor, productQ.data]);

  const p = Number(price) || 0;
  const sp = Number(salePrice) || 0;
  const cp = Number(comparePrice) || 0;
  const ref = cp > 0 ? cp : p;
  const final = sp > 0 ? sp : p;
  const discount = ref > 0 && final < ref ? Math.round((1 - final / ref) * 100) : 0;

  function onSave() {
    update.mutate(
      {
        id: productId,
        patch: {
          price: p,
          sale_price: sp > 0 ? sp : null,
          compare_price: cp > 0 ? cp : null,
        },
      },
      {
        onSuccess: () => toast({ title: "Preços salvos" }),
        onError: (e) => toast({ title: "Erro", description: String(e), variant: "destructive" }),
      },
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label>Preço normal (R$)</Label>
          <Input
            type="number"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>
        <div>
          <Label>Preço promocional</Label>
          <Input
            type="number"
            step="0.01"
            value={salePrice}
            onChange={(e) => setSalePrice(e.target.value)}
          />
        </div>
        <div>
          <Label>Preço comparativo (de)</Label>
          <Input
            type="number"
            step="0.01"
            value={comparePrice}
            onChange={(e) => setComparePrice(e.target.value)}
          />
        </div>
      </div>
      <Card className="bg-muted/30">
        <CardContent className="py-4">
          <p className="text-xs text-muted-foreground mb-1">Preview do preço:</p>
          {ref > final && (
            <p className="text-sm line-through text-muted-foreground">De R$ {ref.toFixed(2)}</p>
          )}
          <p className="text-2xl font-semibold">R$ {final.toFixed(2)}</p>
          {discount > 0 && <Badge className="mt-1">-{discount}%</Badge>}
        </CardContent>
      </Card>
      <Button onClick={onSave} disabled={update.isPending}>
        Salvar preços
      </Button>
    </div>
  );
}

/* ---------------- Step 3: Imagens ---------------- */
function Step3Media({ productId }: { productId: string }) {
  const images = useProductImages(productId);
  const add = useAddProductImage();
  const remove = useRemoveProductImage();
  const setMain = useSetMainProductImage();

  const list = images.data ?? [];

  return (
    <div className="space-y-4">
      <div className="rounded border border-dashed p-4 bg-muted/30">
        <p className="text-sm font-medium mb-2">Adicionar imagem</p>
        <p className="text-xs text-muted-foreground mb-2">
          Recomendado: <strong>800x1000 px</strong>, fundo claro, JPG/PNG até 2MB. A primeira imagem
          é definida como principal.
        </p>
        <FileUploader
          bucket="product-images"
          prefix={`products/${productId}`}
          accept="image/*"
          label="Enviar imagem"
          onUploaded={async (r) => {
            await add.mutateAsync({
              product_id: productId,
              bucket: r.bucket,
              path: r.path,
              filename: r.filename,
              mime_type: r.mime_type,
              size: r.size,
              alt_text: null,
              sort_order: list.length,
              is_main: list.length === 0,
            });
            toast({ title: "Imagem adicionada" });
          }}
        />
      </div>

      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma imagem ainda.</p>
      ) : (
        <ul className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {list.map((img) => {
            const url = resolveMediaUrl(img.bucket, img.path);
            return (
              <li key={img.id} className="border rounded overflow-hidden bg-card">
                <AdminProductImagePreview
                  url={url}
                  alt={img.alt_text ?? img.filename ?? "Imagem do produto"}
                  onRemove={() => remove.mutate({ id: img.id, productId })}
                />
                <div className="p-2 flex items-center justify-between gap-1 flex-wrap">
                  {img.is_main ? (
                    <Badge>Principal</Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setMain.mutate({ productId, imageId: img.id })}
                    >
                      <Star className="h-3 w-3 mr-1" /> Principal
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => remove.mutate({ id: img.id, productId })}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ---------------- Step 4: Estoque ---------------- */
function Step4Stock({ productId }: { productId: string }) {
  const update = useUpdateProduct();
  const productQ = useProduct(productId);
  const [form, setForm] = useState({
    sku: "",
    stock: "0",
    min_stock: "0",
    weight: "",
    height: "",
    width: "",
    length: "",
  });
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  useEffect(() => {
    if (loadedFor === productId) return;
    const p = productQ.data;
    if (!p) return;
    setForm({
      sku: p.sku ?? "",
      stock: String(p.stock ?? 0),
      min_stock: String(p.min_stock ?? 0),
      weight: p.weight != null ? String(p.weight) : "",
      height: p.height != null ? String(p.height) : "",
      width: p.width != null ? String(p.width) : "",
      length: p.length != null ? String(p.length) : "",
    });
    setLoadedFor(productId);
  }, [productId, loadedFor, productQ.data]);
  function onSave() {
    update.mutate(
      {
        id: productId,
        patch: {
          sku: form.sku || null,
          stock: Number(form.stock) || 0,
          min_stock: Number(form.min_stock) || 0,
          weight: form.weight ? Number(form.weight) : null,
          height: form.height ? Number(form.height) : null,
          width: form.width ? Number(form.width) : null,
          length: form.length ? Number(form.length) : null,
        },
      },
      {
        onSuccess: () => toast({ title: "Estoque salvo" }),
        onError: (e) => toast({ title: "Erro", description: String(e), variant: "destructive" }),
      },
    );
  }
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label>SKU</Label>
          <Input
            value={form.sku}
            onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
            placeholder="Ex: TEN-RUN-42"
          />
        </div>
        <div>
          <Label>Estoque</Label>
          <Input
            type="number"
            value={form.stock}
            onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
          />
        </div>
        <div>
          <Label>Estoque mínimo</Label>
          <Input
            type="number"
            value={form.min_stock}
            onChange={(e) => setForm((f) => ({ ...f, min_stock: e.target.value }))}
          />
        </div>
      </div>
      <div className="rounded border p-3 bg-muted/30">
        <p className="text-xs text-muted-foreground mb-2">
          Peso e dimensões são usados pelo <strong>Melhor Envio</strong> para calcular o frete.
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <Label>Peso (kg)</Label>
            <Input
              type="number"
              step="0.01"
              value={form.weight}
              onChange={(e) => setForm((f) => ({ ...f, weight: e.target.value }))}
            />
          </div>
          <div>
            <Label>Altura (cm)</Label>
            <Input
              type="number"
              value={form.height}
              onChange={(e) => setForm((f) => ({ ...f, height: e.target.value }))}
            />
          </div>
          <div>
            <Label>Largura (cm)</Label>
            <Input
              type="number"
              value={form.width}
              onChange={(e) => setForm((f) => ({ ...f, width: e.target.value }))}
            />
          </div>
          <div>
            <Label>Comprimento (cm)</Label>
            <Input
              type="number"
              value={form.length}
              onChange={(e) => setForm((f) => ({ ...f, length: e.target.value }))}
            />
          </div>
        </div>
      </div>
      <Button onClick={onSave} disabled={update.isPending}>
        Salvar estoque
      </Button>
    </div>
  );
}

/* ---------------- Step 5: Variações ---------------- */

const SIZE_LETTERS = ["PP", "P", "M", "G", "GG", "XG"];
const SIZE_NUMBERS = ["34", "35", "36", "37", "38", "39", "40", "41", "42", "43", "44"];
const COLOR_PRESETS = [
  { label: "Preto", hex: "#000000" },
  { label: "Branco", hex: "#FFFFFF" },
  { label: "Cinza", hex: "#808080" },
  { label: "Vermelho", hex: "#E11D48" },
  { label: "Azul", hex: "#2563EB" },
  { label: "Verde", hex: "#16A34A" },
  { label: "Amarelo", hex: "#EAB308" },
  { label: "Rosa", hex: "#EC4899" },
  { label: "Marrom", hex: "#7C3F00" },
  { label: "Bege", hex: "#D9C3A0" },
];

function Step5Variations({ productId }: { productId: string }) {
  const variations = useProductVariations(productId);
  const createVar = useCreateVariation();
  const delVar = useDeleteVariation();
  const qc = useQueryClient();
  const [mode, setMode] = useState<"single" | "multi" | null>(null);
  const [purging, setPurging] = useState(false);



  useEffect(() => {
    if ((variations.data ?? []).length > 0) setMode("multi");
  }, [variations.data]);

  async function chooseSingle() {
    const existing = variations.data ?? [];
    if (existing.length > 0) {
      if (
        !confirm(
          `Este produto possui ${existing.length} variação(ões) configurada(s). ` +
            `Ao marcar como "produto único", TODAS as variações, opções e combinações serão removidas. Continuar?`,
        )
      ) return;
      setPurging(true);
      try {
        await productsService.clearProductVariations(productId);
        await qc.invalidateQueries({ queryKey: ["products", productId] });
        toast({ title: "Variações removidas. Produto agora é único." });
      } catch (e) {
        toast({ title: "Erro ao limpar variações", description: String(e), variant: "destructive" });
        setPurging(false);
        return;
      }
      setPurging(false);

    }
    setMode("single");
  }

  if (mode === null) {
    return (
      <div className="space-y-4">
        <p className="text-sm">Esse produto tem variações?</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={purging}
            onClick={chooseSingle}
            className="border rounded-lg p-4 text-left hover:border-foreground transition disabled:opacity-50"
          >
            <div className="font-semibold mb-1">Não, é produto único</div>
            <p className="text-xs text-muted-foreground">
              Peça única. Usa o estoque, SKU e preço gerais que você já configurou.
            </p>
          </button>
          <button
            type="button"
            onClick={() => setMode("multi")}
            className="border rounded-lg p-4 text-left hover:border-foreground transition"
          >
            <div className="font-semibold mb-1">Sim, tem cor / tamanho / modelo</div>
            <p className="text-xs text-muted-foreground">
              Você vai criar as opções (cor, tamanho…) e o sistema gera cada combinação com SKU,
              estoque e preço próprios.
            </p>
          </button>
        </div>
      </div>
    );
  }

  if (mode === "single") {
    return (
      <div className="space-y-3">
        <div className="border rounded p-4 bg-muted/30 text-sm space-y-2">
          <p>
            <strong>Produto único.</strong> Não exige cor/tamanho. O carrinho e o estoque usam os
            valores gerais do produto (Etapa Estoque).
          </p>
        </div>
        <Button variant="outline" onClick={() => setMode(null)}>Mudar resposta</Button>
      </div>
    );
  }


  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm">
          Crie os eixos de variação (Cor, Tamanho…). Depois gere as combinações na seção abaixo.
        </p>
        <Button variant="ghost" size="sm" onClick={() => setMode(null)}>← Mudar resposta</Button>
      </div>

      <AddVariationPanel
        productId={productId}
        existingTypes={(variations.data ?? []).map((v) => v.type)}
        onCreate={(name, type) =>
          createVar.mutate(
            { product_id: productId, name, type, sort_order: (variations.data ?? []).length },
            { onSuccess: () => toast({ title: "Variação adicionada" }) },
          )
        }
      />

      {(variations.data ?? []).map((v) => (
        <VariationOptionsEditor
          key={v.id}
          variationId={v.id}
          name={v.name}
          type={v.type}
          onDelete={() => delVar.mutate({ id: v.id, productId })}
        />
      ))}

      {(variations.data ?? []).length > 0 && <CombinationsEditor productId={productId} />}
    </div>
  );
}

function AddVariationPanel({
  existingTypes,
  onCreate,
}: {
  productId: string;
  existingTypes: VariationType[];
  onCreate: (name: string, type: VariationType) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border rounded p-3 bg-muted/30 space-y-2">
      {!open ? (
        <Button size="sm" onClick={() => setOpen(true)}>+ Adicionar variação</Button>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={existingTypes.includes("color")}
            onClick={() => { onCreate("Cor", "color"); setOpen(false); }}
            className="border rounded p-3 text-left hover:border-foreground disabled:opacity-50"
          >
            <div className="font-semibold text-sm">Cor</div>
            <p className="text-xs text-muted-foreground">Bolinha colorida + nome (Preto, Branco…)</p>
          </button>
          <button
            type="button"
            onClick={() => { onCreate("Tamanho", "size"); setOpen(false); }}
            className="border rounded p-3 text-left hover:border-foreground"
          >
            <div className="font-semibold text-sm">Tamanho (PP, P, M, G, GG, XG)</div>
            <p className="text-xs text-muted-foreground">Tamanhos por letra.</p>
          </button>
          <button
            type="button"
            onClick={() => { onCreate("Numeração", "size"); setOpen(false); }}
            className="border rounded p-3 text-left hover:border-foreground"
          >
            <div className="font-semibold text-sm">Numeração (34 a 44)</div>
            <p className="text-xs text-muted-foreground">Tamanhos por número.</p>
          </button>
          <button
            type="button"
            onClick={() => { onCreate("Personalizado", "custom"); setOpen(false); }}
            className="border rounded p-3 text-left hover:border-foreground"
          >
            <div className="font-semibold text-sm">Personalizado</div>
            <p className="text-xs text-muted-foreground">Material, voltagem, sabor, etc.</p>
          </button>
        </div>
      )}
    </div>
  );
}

function VariationOptionsEditor({
  variationId,
  name,
  type,
  onDelete,
}: {
  variationId: string;
  name: string;
  type: VariationType;
  onDelete: () => void;
}) {
  const options = useVariationOptions(variationId);
  const create = useCreateVariationOption();
  const del = useDeleteVariationOption();
  const [label, setLabel] = useState("");
  const [hex, setHex] = useState("#000000");

  const isColor = type === "color";
  const isSize = type === "size";
  const isNumber = isSize && /numera/i.test(name);

  const presetLabels: string[] = isColor
    ? COLOR_PRESETS.map((c) => c.label)
    : isNumber
      ? SIZE_NUMBERS
      : isSize
        ? SIZE_LETTERS
        : [];
  const existingLabels = new Set((options.data ?? []).map((o) => o.label.toUpperCase()));

  function addOption(lbl: string, colorHex?: string) {
    if (!lbl.trim() || existingLabels.has(lbl.trim().toUpperCase())) return;
    create.mutate({
      variation_id: variationId,
      label: lbl.trim(),
      value: null,
      color_hex: colorHex ?? null,
      sku: null,
      price_delta: 0,
      stock: 0,
      active: true,
      sort_order: (options.data ?? []).length,
    });
  }

  return (
    <div className="border rounded p-3 space-y-3">
      <div className="flex items-center justify-between">
        <p className="font-medium text-sm">{name}</p>
        <Button size="sm" variant="ghost" onClick={onDelete}>
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>

      {presetLabels.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {presetLabels.map((lbl) => {
            const used = existingLabels.has(lbl.toUpperCase());
            const preset = isColor ? COLOR_PRESETS.find((p) => p.label === lbl) : null;
            return (
              <button
                key={lbl}
                type="button"
                disabled={used}
                onClick={() => addOption(lbl, preset?.hex)}
                className="text-xs border rounded px-2 py-1 hover:border-foreground disabled:opacity-40 inline-flex items-center gap-1"
              >
                {preset && (
                  <span
                    className="inline-block h-3 w-3 rounded-full border"
                    style={{ background: preset.hex }}
                  />
                )}
                {lbl}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap gap-2 items-end border-t pt-2">
        <div className="flex-1 min-w-[120px]">
          <Label className="text-xs">Adicionar opção</Label>
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={isColor ? "Ex: Verde Militar" : "Ex: 39 ou GG"}
            className="h-8"
          />
        </div>
        {isColor && (
          <div className="w-24">
            <Label className="text-xs">Cor</Label>
            <div className="flex items-center gap-1">
              <input
                type="color"
                value={hex}
                onChange={(e) => setHex(e.target.value)}
                className="h-8 w-8 border rounded cursor-pointer"
              />
              <Input
                value={hex}
                onChange={(e) => setHex(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>
        )}
        <Button size="sm" onClick={() => { addOption(label, isColor ? hex : undefined); setLabel(""); }}>
          Adicionar
        </Button>
      </div>

      <ul className="text-xs space-y-1">
        {(options.data ?? []).map((o) => (
          <li key={o.id} className="flex items-center justify-between border rounded px-2 py-1">
            <span className="inline-flex items-center gap-2">
              {isColor && (
                <span
                  className="inline-block h-4 w-4 rounded-full border"
                  style={{ background: o.color_hex || "#eee" }}
                />
              )}
              {o.label}
            </span>
            <Button size="sm" variant="ghost" onClick={() => del.mutate({ id: o.id, variationId })}>
              <Trash2 className="h-3 w-3" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------- Combinações ---------------- */

interface VariantRowEdit {
  id: string;
  optionIds: string[];
  sku: string;
  stock: string;
  price: string;        // preço final (vazio = usa base + delta)
  priceDelta: string;   // adicional
  active: boolean;
}

function CombinationsEditor({ productId }: { productId: string }) {
  const variations = useProductVariations(productId);
  const variants = useProductVariants(productId);
  const links = useVariantOptionLinks(productId);
  const createVariant = useCreateProductVariant();
  const updateVariant = useUpdateProductVariant();
  const deleteVariant = useDeleteProductVariant();
  const setLinks = useSetVariantOptions();

  // carrega opções de todas as variações
  const allOptionsQ = useQuery({
    queryKey: ["products", productId, "all-options-admin", (variations.data ?? []).map((v) => v.id).join(",")],
    enabled: (variations.data ?? []).length > 0,
    queryFn: async () => {
      const out: Record<string, ProductVariationOption[]> = {};
      for (const v of variations.data ?? []) {
        out[v.id] = await productsService.listVariationOptions(v.id);
      }
      return out;
    },
  });

  const optionsByVar = allOptionsQ.data ?? {};

  // variants sem vínculos = combinações incompletas (tentativas anteriores que falharam no link)
  const orphanVariantIds = useMemo(() => {
    const linked = new Set((links.data ?? []).map((l) => l.variant_id));
    return (variants.data ?? []).filter((v) => !linked.has(v.id)).map((v) => v.id);
  }, [variants.data, links.data]);

  // limpa variantes órfãs (sem vínculos) — invocado por botão e por generateCombos
  async function cleanOrphans(): Promise<number> {
    let removed = 0;
    for (const orphanId of orphanVariantIds) {
      try {
        await deleteVariant.mutateAsync({ id: orphanId, productId });
        removed++;
      } catch { /* ignore */ }
    }
    return removed;
  }

  // gera combinações cartesianas — ignora variações vazias
  async function generateCombos() {
    if (!variations.data?.length) return;
    const orderedVars = [...variations.data].sort((a, b) => a.sort_order - b.sort_order);
    // Filtra variações que tenham ao menos UMA opção ativa.
    // Variações vazias (ex.: "Personalizado" sem opção) são ignoradas, não bloqueiam.
    const usableVars = orderedVars.filter(
      (v) => (optionsByVar[v.id] ?? []).some((o) => o.active),
    );
    if (usableVars.length === 0) {
      toast({
        title: "Adicione opções a pelo menos uma variação",
        description: "Variações vazias são ignoradas. Crie cores/tamanhos antes de gerar.",
        variant: "destructive",
      });
      return;
    }
    const lists: ProductVariationOption[][] = usableVars.map(
      (v) => (optionsByVar[v.id] ?? []).filter((o) => o.active),
    );
    const cartesian: ProductVariationOption[][] = lists.reduce<ProductVariationOption[][]>(
      (acc, list) => acc.flatMap((prev) => list.map((o) => [...prev, o])),
      [[]],
    );

    // Remove variantes órfãs (sem vínculos) antes de gerar
    const removed = await cleanOrphans();

    const existing = new Set<string>();
    for (const v of variants.data ?? []) {
      if (orphanVariantIds.includes(v.id)) continue;
      const ids = (links.data ?? [])
        .filter((l) => l.variant_id === v.id)
        .map((l) => l.option_id)
        .sort();
      if (ids.length) existing.add(ids.join("|"));
    }

    let created = 0;
    for (let idx = 0; idx < cartesian.length; idx++) {
      const combo = cartesian[idx];
      const optionIds = combo.map((o) => o.id);
      if (optionIds.length === 0) continue; // segurança extra
      const key = [...optionIds].sort().join("|");
      if (existing.has(key)) continue;
      try {
        const v = await createVariant.mutateAsync({
          product_id: productId, stock: 0, price_delta: 0, active: true, sort_order: idx,
        });
        // Vincula opções IMEDIATAMENTE; se falhar, desfaz o variant para não deixar órfão.
        try {
          await setLinks.mutateAsync({ variantId: v.id, optionIds, productId });
          created++;
        } catch (linkErr) {
          await deleteVariant.mutateAsync({ id: v.id, productId }).catch(() => {});
          throw linkErr;
        }
      } catch (e) {
        toast({ title: "Erro ao criar combinação", description: String(e), variant: "destructive" });
      }
    }
    if (created === 0 && removed === 0) toast({ title: "Todas as combinações já existem" });
    else toast({ title: `${created} combinações criadas${removed ? ` · ${removed} incompletas removidas` : ""}` });
  }

  // monta labels por variant_id, ordenadas pela ordem das variações
  const labelByVariant = useMemo(() => {
    const optById = new Map<string, { opt: ProductVariationOption; varSort: number }>();
    for (const v of variations.data ?? []) {
      for (const o of optionsByVar[v.id] ?? []) {
        optById.set(o.id, { opt: o, varSort: v.sort_order });
      }
    }
    const out: Record<string, string> = {};
    for (const v of variants.data ?? []) {
      const ids = (links.data ?? []).filter((l) => l.variant_id === v.id).map((l) => l.option_id);
      if (ids.length === 0) { out[v.id] = "⚠ Combinação incompleta"; continue; }
      const parts = ids
        .map((id) => optById.get(id))
        .filter((x): x is { opt: ProductVariationOption; varSort: number } => !!x)
        .sort((a, b) => a.varSort - b.varSort)
        .map((x) => x.opt.label);
      out[v.id] = parts.join(" / ") || "⚠ Combinação incompleta";
    }
    return out;
  }, [variants.data, links.data, optionsByVar, variations.data]);

  return (
    <div className="border rounded p-3 space-y-3 bg-muted/20">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="font-semibold text-sm">Combinações vendáveis</p>
        <div className="flex gap-2">
          {orphanVariantIds.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                const n = await cleanOrphans();
                toast({ title: `${n} combinação(ões) incompleta(s) removida(s)` });
              }}
            >
              <Trash2 className="h-3 w-3 mr-1" /> Limpar incompletas ({orphanVariantIds.length})
            </Button>
          )}
          <Button size="sm" onClick={generateCombos}>
            <Wand2 className="h-3 w-3 mr-1" /> Gerar combinações
          </Button>
        </div>
      </div>

      {(variants.data ?? []).length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Clique em <strong>Gerar combinações</strong> para criar uma linha por combinação
          (ex.: Preto/P, Preto/M, Branco/P…). Depois edite SKU, estoque e preço de cada uma.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-left text-muted-foreground border-b">
              <tr>
                <th className="py-1">Combinação</th>
                <th className="py-1">SKU</th>
                <th className="py-1 w-20">Estoque</th>
                <th className="py-1 w-24">Preço final</th>
                <th className="py-1 w-24">ou +R$</th>
                <th className="py-1 w-16">Ativo</th>
                <th className="py-1"></th>
              </tr>
            </thead>
            <tbody>
              {(variants.data ?? []).map((v) => (
                <VariantRow
                  key={v.id}
                  label={labelByVariant[v.id] ?? ""}
                  variant={v}
                  productId={productId}
                  onUpdate={(patch) => updateVariant.mutate({ id: v.id, productId, patch })}
                  onDelete={() => deleteVariant.mutate({ id: v.id, productId })}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function VariantRow({
  label,
  variant,
  onUpdate,
  onDelete,
}: {
  label: string;
  variant: import("@/types/product_variation").ProductVariant;
  productId: string;
  onUpdate: (patch: Partial<import("@/types/product_variation").ProductVariant>) => void;
  onDelete: () => void;
}) {
  const [sku, setSku] = useState(variant.sku ?? "");
  const [stock, setStock] = useState(String(variant.stock));
  const [price, setPrice] = useState(variant.price != null ? String(variant.price) : "");
  const [delta, setDelta] = useState(String(variant.price_delta ?? 0));
  const [active, setActive] = useState(variant.active);

  function save() {
    onUpdate({
      sku: sku || null,
      stock: Number(stock) || 0,
      price: price === "" ? null : Number(price),
      price_delta: Number(delta) || 0,
      active,
    });
  }

  return (
    <tr className="border-b">
      <td className="py-1 font-medium">{label}</td>
      <td className="py-1"><Input value={sku} onChange={(e) => setSku(e.target.value)} onBlur={save} className="h-7 text-xs" /></td>
      <td className="py-1"><Input type="number" value={stock} onChange={(e) => setStock(e.target.value)} onBlur={save} className="h-7 text-xs" /></td>
      <td className="py-1"><Input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} onBlur={save} className="h-7 text-xs" placeholder="—" /></td>
      <td className="py-1"><Input type="number" step="0.01" value={delta} onChange={(e) => setDelta(e.target.value)} onBlur={save} className="h-7 text-xs" /></td>
      <td className="py-1 text-center">
        <Checkbox checked={active} onCheckedChange={(v) => { setActive(!!v); onUpdate({ active: !!v }); }} />
      </td>
      <td className="py-1">
        <Button size="sm" variant="ghost" onClick={onDelete}><Trash2 className="h-3 w-3" /></Button>
      </td>
    </tr>
  );
}



/* ---------------- Step 6: SEO ---------------- */
function Step6Seo({ productId }: { productId: string }) {
  const update = useUpdateProduct();
  const productQ = useProduct(productId);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  useEffect(() => {
    if (loadedFor === productId) return;
    const p = productQ.data;
    if (!p) return;
    setTitle(p.seo_title ?? "");
    setDesc(p.seo_description ?? "");
    setLoadedFor(productId);
  }, [productId, loadedFor, productQ.data]);
  function onSave() {
    update.mutate(
      { id: productId, patch: { seo_title: title || null, seo_description: desc || null } },
      {
        onSuccess: () => toast({ title: "SEO salvo" }),
      },
    );
  }
  return (
    <div className="space-y-4">
      <div>
        <Label>Título SEO</Label>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} />
      </div>
      <div>
        <Label>Descrição SEO</Label>
        <Textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={160} />
      </div>
      <Card className="bg-white border">
        <CardContent className="py-3">
          <p className="text-xs text-muted-foreground mb-1">Preview Google:</p>
          <p className="text-blue-700 text-base truncate">{title || "Título do produto"}</p>
          <p className="text-green-700 text-xs">sualoja.com.br › produto › ...</p>
          <p className="text-sm text-muted-foreground line-clamp-2">
            {desc || "Descrição que aparecerá nos resultados de busca."}
          </p>
        </CardContent>
      </Card>
      <Button onClick={onSave} disabled={update.isPending}>
        Salvar SEO
      </Button>
    </div>
  );
}

/* ---------------- Step 7: Revisão ---------------- */
function Step7Review({ productId, onPublish }: { productId: string; onPublish: () => void }) {
  const images = useProductImages(productId);
  const update = useUpdateProduct();
  const remove = useRemoveProductImage();
  const main = (images.data ?? []).find((i) => i.is_main) ?? (images.data ?? [])[0];
  const url = main ? resolveMediaUrl(main.bucket, main.path) : null;

  function publish() {
    update.mutate(
      { id: productId, patch: { active: true } },
      {
        onSuccess: () => {
          toast({ title: "Produto publicado!" });
          onPublish();
        },
        onError: (e) => toast({ title: "Erro", description: String(e), variant: "destructive" }),
      },
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Revise antes de publicar. Você pode voltar a qualquer etapa.
      </p>
      <div className="border rounded p-4 flex gap-4">
        <div className="w-32 h-40 bg-muted rounded overflow-hidden">
          {main ? (
            <AdminReviewImagePreview
              url={url}
              alt={main.alt_text ?? main.filename ?? "Imagem do produto"}
              onRemove={() => remove.mutate({ id: main.id, productId })}
            />
          ) : (
            <div className="text-xs p-2 text-muted-foreground">Sem imagem</div>
          )}
        </div>
        <div className="text-sm space-y-1">
          <p className="font-semibold">Preview do card</p>
          <p className="text-muted-foreground">
            A imagem principal aparece em destaque na grade da loja.
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button onClick={publish} disabled={update.isPending}>
          <CheckCircle2 className="h-4 w-4 mr-1" /> Publicar produto
        </Button>
        <Button variant="outline" onClick={onPublish}>
          Salvar como rascunho e fechar
        </Button>
      </div>
    </div>
  );
}

function AdminReviewImagePreview({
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
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-2 text-center">
        <p className="text-xs font-medium text-destructive">Imagem não encontrada</p>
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
      className="h-full w-full object-cover"
      onError={() => setFailed(true)}
    />
  );
}

function AdminProductImagePreview({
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
      <div className="aspect-square w-full bg-muted p-3 flex flex-col items-center justify-center gap-3 text-center">
        <p className="text-sm font-medium text-destructive">Imagem não encontrada</p>
        <Button type="button" size="sm" variant="destructive" onClick={onRemove}>
          Remover registro quebrado
        </Button>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      className="aspect-square w-full object-cover"
      onError={() => setFailed(true)}
    />
  );
}
