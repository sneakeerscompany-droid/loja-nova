import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useIntegrations, useSaveIntegration, useTestIntegration } from "@/hooks/useIntegrations";
import { useShippingSettings } from "@/hooks/useAppSettings";
import type { Integration, IntegrationProvider } from "@/types/integrations";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/lib/toast";
import { Copy, ExternalLink } from "lucide-react";

export const Route = createFileRoute("/admin/integracoes")({
  component: IntegracoesPage,
});

interface ProviderField {
  key: string;
  label: string;
  secret?: boolean;
  placeholder?: string;
  help?: string;
}
interface ProviderDef {
  id: IntegrationProvider;
  name: string;
  description: string;
  fields: ProviderField[];
  webhookPath?: string;
  docs?: { label: string; url: string }[];
  instructions: string[];
}

const PROVIDERS: ProviderDef[] = [
  {
    id: "mercadopago",
    name: "Mercado Pago",
    description: "Receba pagamentos por Pix, cartão e boleto.",
    fields: [
      {
        key: "access_token",
        label: "Access Token",
        secret: true,
        placeholder: "APP_USR-… ou TEST-…",
        help: "Token privado da sua aplicação.",
      },
      {
        key: "public_key",
        label: "Public Key",
        placeholder: "APP_USR-… ou TEST-…",
        help: "Chave pública usada pelo checkout.",
      },
      {
        key: "webhook_secret",
        label: "Webhook Secret",
        secret: true,
        placeholder: "Chave secreta do webhook (HMAC)",
        help: "Painel MP → Suas integrações → sua aplicação → Webhooks → copie a 'Chave secreta' (Secret Key) gerada para a URL de webhook abaixo. Modo Produção e Teste possuem secrets diferentes.",
      },
    ],
    webhookPath: "/api/public/webhooks/mercadopago",
    docs: [
      { label: "Painel Mercado Pago", url: "https://www.mercadopago.com.br/developers/panel" },
    ],
    instructions: [
      "1. Crie uma aplicação no painel do Mercado Pago.",
      "2. Copie o Access Token e a Public Key (use TEST- em Sandbox).",
      "3. Cole abaixo, salve e teste a conexão.",
      "4. Copie a URL de Webhook e cole nas notificações da aplicação.",
    ],
  },
  {
    id: "melhorenvio",
    name: "Melhor Envio",
    description: "Cotação e impressão de etiquetas (Correios, transportadoras).",
    fields: [
      {
        key: "access_token",
        label: "Access Token",
        secret: true,
        placeholder: "Token OAuth",
        help: "Gere em Apps → Tokens no painel Melhor Envio.",
      },
      {
        key: "from_postal_code",
        label: "CEP de origem",
        placeholder: "Ex: 01001-000",
        help: "CEP de onde os pedidos saem.",
      },
    ],
    webhookPath: "/api/public/webhooks/melhorenvio",
    docs: [{ label: "Painel Melhor Envio", url: "https://melhorenvio.com.br/painel" }],
    instructions: [
      "1. Crie uma aplicação no Melhor Envio (Apps).",
      "2. Gere um token OAuth e cole abaixo.",
      "3. Informe o CEP de origem dos envios.",
      "4. Salve e teste — o token deve aparecer como válido.",
    ],
  },
  {
    id: "meta_pixel",
    name: "Meta Pixel",
    description: "Rastreamento de eventos do Facebook/Instagram.",
    fields: [{ key: "pixel_id", label: "Pixel ID", placeholder: "Ex: 1234567890" }],
    instructions: ["1. Em business.facebook.com, copie o ID do Pixel.", "2. Cole aqui e salve."],
  },
  {
    id: "ga4",
    name: "Google Analytics 4",
    description: "Métricas e funil de conversão.",
    fields: [{ key: "measurement_id", label: "Measurement ID", placeholder: "G-XXXXXXXXXX" }],
    instructions: ["1. Em analytics.google.com, copie o Measurement ID.", "2. Cole aqui e salve."],
  },
];

function IntegracoesPage() {
  const q = useIntegrations();
  const list = q.data ?? [];

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="text-2xl font-semibold">Integrações</h1>
        <p className="text-sm text-muted-foreground">Conecte serviços externos.</p>
      </header>
      {PROVIDERS.map((p) => {
        const current = list.find((i) => i.provider === p.id);
        return <IntegrationCard key={p.id} def={p} current={current} />;
      })}
    </div>
  );
}

function IntegrationCard({ def, current }: { def: ProviderDef; current?: Integration }) {
  const save = useSaveIntegration();
  const test = useTestIntegration();
  const shipping = useShippingSettings();
  const [enabled, setEnabled] = useState(false);
  const [sandbox, setSandbox] = useState(true);
  const [config, setConfig] = useState<Record<string, string>>({});

  useEffect(() => {
    if (current) {
      setEnabled(current.enabled);
      setSandbox(current.sandbox);
      setConfig((current.config as Record<string, string>) ?? {});
    }
  }, [current]);

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const webhookUrl = def.webhookPath ? `${origin}${def.webhookPath}` : null;

  function onSave() {
    save.mutate(
      { provider: def.id, patch: { enabled, sandbox, config } },
      {
        onSuccess: () => toast({ title: `${def.name} salvo` }),
        onError: (err) =>
          toast({ title: "Erro", description: String(err), variant: "destructive" }),
      },
    );
  }

  function onTest() {
    const requiredOk = def.fields.every((f) => (config[f.key] ?? "").trim().length > 0);
    const result = requiredOk
      ? { ok: true, status: "ok" as const }
      : {
          ok: false,
          status: "missing_config" as const,
          error: "Preencha todos os campos antes de testar.",
        };
    test.mutate(
      { provider: def.id, result },
      {
        onSuccess: () =>
          toast({
            title: result.ok ? "Conexão registrada" : "Falha registrada",
            description: result.error,
            variant: result.ok ? undefined : "destructive",
          }),
      },
    );
  }

  async function copyWebhook() {
    if (!webhookUrl) return;
    await navigator.clipboard.writeText(webhookUrl);
    toast({ title: "URL copiada" });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <div>
          <CardTitle>{def.name}</CardTitle>
          <p className="text-xs text-muted-foreground mt-1">{def.description}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          {current?.last_connection_status && (
            <Badge variant={current.last_connection_status === "ok" ? "default" : "destructive"}>
              {current.last_connection_status}
            </Badge>
          )}
          <Badge variant={sandbox ? "secondary" : "default"}>
            {sandbox ? "Sandbox" : "Produção"}
          </Badge>
          <Badge variant={enabled ? "default" : "outline"}>{enabled ? "Ativo" : "Inativo"}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded bg-muted/40 p-3 text-xs space-y-1">
          {def.instructions.map((i) => (
            <p key={i}>{i}</p>
          ))}
          {def.docs && (
            <div className="pt-1">
              {def.docs.map((d) => (
                <a
                  key={d.url}
                  href={d.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <ExternalLink className="h-3 w-3" /> {d.label}
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={enabled} onCheckedChange={(v) => setEnabled(Boolean(v))} />
            Ativado
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={sandbox} onCheckedChange={(v) => setSandbox(Boolean(v))} />
            Sandbox (modo teste)
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {def.fields.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label>{f.label}</Label>
              <Input
                type={f.secret ? "password" : "text"}
                placeholder={f.placeholder}
                value={config[f.key] ?? ""}
                onChange={(e) => setConfig((c) => ({ ...c, [f.key]: e.target.value }))}
              />
              {f.help && <p className="text-xs text-muted-foreground">{f.help}</p>}
            </div>
          ))}
        </div>

        {def.id === "melhorenvio" && (
          <div className="rounded border p-3 text-xs">
            CEP de origem em Configurações:{" "}
            <strong>{shipping.data?.origin_cep || "não definido"}</strong>
            {!shipping.data?.origin_cep && (
              <span className="text-destructive">
                {" "}
                — defina em /admin/configuracoes para liberar a cotação de frete.
              </span>
            )}
          </div>
        )}

        {webhookUrl && (
          <div className="rounded border p-3 space-y-1.5">
            <Label className="text-xs">URL de Webhook (cole no painel do {def.name})</Label>
            <div className="flex gap-2">
              <Input readOnly value={webhookUrl} className="font-mono text-xs" />
              <Button type="button" variant="outline" size="sm" onClick={copyWebhook}>
                <Copy className="h-3 w-3 mr-1" /> Copiar
              </Button>
            </div>
          </div>
        )}

        {current?.last_error && (
          <p className="text-xs text-destructive">Último erro: {current.last_error}</p>
        )}
        {current?.last_connection_test && (
          <p className="text-xs text-muted-foreground">
            Último teste: {new Date(current.last_connection_test).toLocaleString("pt-BR")}
          </p>
        )}

        <div className="flex gap-2">
          <Button onClick={onSave} disabled={save.isPending}>
            Salvar
          </Button>
          <Button variant="outline" onClick={onTest} disabled={test.isPending}>
            Testar conexão
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
