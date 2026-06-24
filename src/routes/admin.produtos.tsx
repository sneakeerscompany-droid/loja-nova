import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  useProducts,
  useDeleteProduct,
  useUpdateProduct,
  useDuplicateProduct,
} from "@/hooks/useProducts";
import { useCategories } from "@/hooks/useCategories";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/lib/toast";
import { ProductWizard } from "@/components/admin/ProductWizard";
import { Plus, Pencil, Copy, Trash2, ImageOff } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { listProductImages } from "@/services/products.service";
import { resolveMediaUrl } from "@/utils/media";

export const Route = createFileRoute("/admin/produtos")({
  component: ProdutosPage,
});

function ProdutosPage() {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const list = useProducts({ search: search || undefined, limit: 200 });
  const categories = useCategories();
  const update = useUpdateProduct();
  const remove = useDeleteProduct();
  const dup = useDuplicateProduct();

  const filtered = useMemo(() => {
    return (list.data ?? []).filter((p) => {
      if (categoryId && p.category_id !== categoryId) return false;
      if (status === "active" && !p.active) return false;
      if (status === "inactive" && p.active) return false;
      return true;
    });
  }, [list.data, categoryId, status]);

  return (
    <div className="space-y-6 max-w-6xl">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Produtos</h1>
          <p className="text-sm text-muted-foreground">Catálogo da loja.</p>
        </div>
        <Button
          onClick={() => {
            setEditingId(null);
            setWizardOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-1" /> Criar produto completo
        </Button>
      </header>

      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 space-y-0">
          <CardTitle>Catálogo</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Input
              className="w-48"
              placeholder="Buscar…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="border rounded h-9 px-2 bg-background text-sm"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">Todas categorias</option>
              {(categories.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              className="border rounded h-9 px-2 bg-background text-sm"
              value={status}
              onChange={(e) => setStatus(e.target.value as "all" | "active" | "inactive")}
            >
              <option value="all">Todos status</option>
              <option value="active">Ativos</option>
              <option value="inactive">Inativos</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {list.isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando…</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum produto encontrado.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground border-b">
                  <tr>
                    <th className="py-2 w-16"></th>
                    <th className="py-2">Produto</th>
                    <th className="py-2">Preço</th>
                    <th className="py-2">Estoque</th>
                    <th className="py-2">Status</th>
                    <th className="py-2 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id} className="border-b last:border-0">
                      <td className="py-2">
                        <ProductThumb productId={p.id} />
                      </td>
                      <td className="py-2">
                        <div className="font-medium truncate max-w-xs">{p.name}</div>
                        <div className="text-xs text-muted-foreground truncate max-w-xs">
                          /{p.slug}
                        </div>
                      </td>
                      <td className="py-2">
                        {p.sale_price ? (
                          <div>
                            <div className="text-xs line-through text-muted-foreground">
                              R$ {Number(p.price).toFixed(2)}
                            </div>
                            <div>R$ {Number(p.sale_price).toFixed(2)}</div>
                          </div>
                        ) : (
                          <span>R$ {Number(p.price).toFixed(2)}</span>
                        )}
                      </td>
                      <td className="py-2">
                        <span
                          className={p.stock <= p.min_stock ? "text-destructive font-medium" : ""}
                        >
                          {p.stock}
                        </span>
                      </td>
                      <td className="py-2">
                        <div className="flex gap-1 flex-wrap">
                          <Badge variant={p.active ? "default" : "outline"}>
                            {p.active ? "Ativo" : "Inativo"}
                          </Badge>
                          {p.featured && <Badge variant="secondary">Destaque</Badge>}
                        </div>
                      </td>
                      <td className="py-2">
                        <div className="flex justify-end gap-1 flex-wrap">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              update.mutate({ id: p.id, patch: { active: !p.active } })
                            }
                          >
                            {p.active ? "Desativar" : "Ativar"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            title="Editar guiado"
                            onClick={() => {
                              setEditingId(p.id);
                              setWizardOpen(true);
                            }}
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Link to="/admin/produtos/$id" params={{ id: p.id }}>
                            <Button size="sm" variant="outline" title="Edição avançada">
                              Avançado
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="outline"
                            title="Duplicar"
                            onClick={() =>
                              dup.mutate(p.id, { onSuccess: () => toast({ title: "Duplicado" }) })
                            }
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            title="Excluir"
                            onClick={() => {
                              if (confirm(`Excluir "${p.name}"?`)) remove.mutate(p.id);
                            }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <ProductWizard
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        productId={editingId}
        onDone={() => list.refetch()}
      />
    </div>
  );
}

function ProductThumb({ productId }: { productId: string }) {
  const q = useQuery({
    queryKey: ["products", productId, "images"],
    queryFn: () => listProductImages(productId),
  });
  const main = (q.data ?? []).find((i) => i.is_main) ?? (q.data ?? [])[0];
  const url = main ? resolveMediaUrl(main.bucket, main.path) : null;
  if (!url) {
    return (
      <div className="w-12 h-12 rounded bg-muted flex items-center justify-center text-muted-foreground">
        <ImageOff className="h-4 w-4" />
      </div>
    );
  }
  return <SafeProductThumb url={url} />;
}

function SafeProductThumb({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="w-12 h-12 rounded bg-muted flex items-center justify-center text-muted-foreground">
        <ImageOff className="h-4 w-4" />
      </div>
    );
  }
  return <img src={url} alt="" className="w-12 h-12 rounded object-cover" onError={() => setFailed(true)} />;
}
