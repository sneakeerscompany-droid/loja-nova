import { createFileRoute } from "@tanstack/react-router";
import { useWebhookLogs, useSystemErrors, useClaimFirstAdmin } from "@/hooks/useSystem";
import { useSeedDemo, useClearDemo } from "@/hooks/useDemo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/admin/sistema")({
  component: SistemaPage,
});

const PUBLIC_BUCKETS = ["product-images", "category-images", "brand-logos", "banners", "blog-media", "store-assets", "user-avatars"];
const PRIVATE_BUCKETS = ["shipping-labels", "invoices", "imports"];

function SistemaPage() {
  const webhooks = useWebhookLogs(5);
  const errors = useSystemErrors(5);
  const claim = useClaimFirstAdmin();
  const seed = useSeedDemo();
  const clear = useClearDemo();

  function onSeed() {
    seed.mutate(undefined, {
      onSuccess: (r) => toast({ title: "Loja demo populada", description: `${r.products} produtos, ${r.categories} categorias, ${r.banners} banners.` }),
      onError: (err) => toast({ title: "Erro", description: String(err), variant: "destructive" }),
    });
  }
  function onClear() {
    if (!confirm("Remover TODOS os dados de demonstração? Dados reais não serão afetados.")) return;
    clear.mutate(undefined, {
      onSuccess: (r) => toast({ title: "Dados demo removidos", description: `${r.products} produtos apagados.` }),
      onError: (err) => toast({ title: "Erro", description: String(err), variant: "destructive" }),
    });
  }

  const healthOk = !webhooks.isError && !errors.isError;
  const lastWebhook = (webhooks.data ?? [])[0];
  const lastError = (errors.data ?? [])[0];

  function onClaim() {
    claim.mutate(undefined, {
      onSuccess: (granted) => toast({
        title: granted ? "Admin concedido" : "Não concedido",
        description: granted ? "Você agora é admin." : "Já existe um admin ou usuário não autenticado.",
      }),
      onError: (err) => toast({ title: "Erro", description: String(err), variant: "destructive" }),
    });
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="text-2xl font-semibold">Sistema</h1>
        <p className="text-sm text-muted-foreground">Diagnóstico e operações de manutenção.</p>
      </header>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Health check</CardTitle>
          <Badge variant={healthOk ? "default" : "destructive"}>{healthOk ? "OK" : "Falhando"}</Badge>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Conectividade com o banco via hooks/services.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Buckets</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div>
            <div className="text-xs uppercase text-muted-foreground mb-1">Públicos</div>
            <div className="flex flex-wrap gap-1.5">
              {PUBLIC_BUCKETS.map((b) => <Badge key={b} variant="outline">{b}</Badge>)}
            </div>
          </div>
          <div>
            <div className="text-xs uppercase text-muted-foreground mb-1">Privados</div>
            <div className="flex flex-wrap gap-1.5">
              {PRIVATE_BUCKETS.map((b) => <Badge key={b} variant="outline">{b}</Badge>)}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Último webhook</CardTitle></CardHeader>
        <CardContent className="text-sm">
          {webhooks.isLoading ? "Carregando…" :
            lastWebhook ? (
              <div className="space-y-1">
                <div><span className="text-muted-foreground">Provider:</span> {lastWebhook.provider}</div>
                <div><span className="text-muted-foreground">Evento:</span> {lastWebhook.event_type ?? "—"}</div>
                <div><span className="text-muted-foreground">Recebido em:</span> {lastWebhook.received_at}</div>
              </div>
            ) : <span className="text-muted-foreground">Nenhum webhook registrado.</span>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Último erro</CardTitle></CardHeader>
        <CardContent className="text-sm">
          {errors.isLoading ? "Carregando…" :
            lastError ? (
              <div className="space-y-1">
                <div className="font-medium">{lastError.message ?? "Erro"}</div>
                <div className="text-xs text-muted-foreground">{lastError.occurred_at}</div>
                {lastError.context && <pre className="text-xs mt-2 p-2 rounded bg-muted overflow-auto">{JSON.stringify(lastError.context, null, 2)}</pre>}
              </div>
            ) : <span className="text-muted-foreground">Nenhum erro registrado.</span>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Bootstrap</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Concede o papel de admin ao usuário autenticado atual — apenas se ainda não existir um admin.
          </p>
          <Button onClick={onClaim} disabled={claim.isPending}>
            {claim.isPending ? "Processando…" : "Claim first admin"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Dados de demonstração</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Popula a loja com categorias, banners, páginas e 12 produtos fictícios para demonstração visual.
            Tudo é marcado como <code>demo</code> e pode ser removido a qualquer momento sem afetar dados reais.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={onSeed} disabled={seed.isPending || clear.isPending}>
              {seed.isPending ? "Populando…" : "Popular loja de demonstração"}
            </Button>
            <Button variant="outline" onClick={onClear} disabled={seed.isPending || clear.isPending}>
              {clear.isPending ? "Removendo…" : "Limpar dados de demonstração"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
