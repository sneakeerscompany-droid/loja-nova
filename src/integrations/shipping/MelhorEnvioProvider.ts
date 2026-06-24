// Provider Melhor Envio — SERVER-ONLY.
// Nunca importar de componente/rota client-side: usa access_token sigiloso.
// Suporta refresh automático do OAuth2 quando próximo de expirar.

export interface MeConfig {
  client_id?: string;
  client_secret?: string;
  access_token: string;
  refresh_token?: string;
  token_expires_at?: string;          // ISO
  refresh_token_expires_at?: string;  // ISO
  user_agent?: string;
  from_postal_code?: string;
  // webhook
  webhook_secret?: string;
}

export interface MeProduct {
  id: string;
  width: number;       // cm
  height: number;
  length: number;
  weight: number;      // kg
  insurance_value: number;
  quantity: number;
}

export interface MeQuoteInput {
  to_postal_code: string;
  products: MeProduct[];
  from_postal_code?: string;
}

export interface MeQuote {
  id: number;             // service id ME
  name: string;
  company: { id: number; name: string; picture?: string | null };
  price: number;
  custom_price?: number | null;
  delivery_time: number;
  delivery_range?: { min: number; max: number };
  error?: string | null;
  raw: unknown;
}

export interface MeBuyInput {
  serviceId: number;
  to: {
    name: string;
    phone?: string;
    email?: string;
    document?: string;
    postal_code: string;
    address: string;
    number: string;
    complement?: string;
    district: string;
    city: string;
    state_abbr: string;
    country_id?: string;
  };
  from: {
    name: string;
    phone?: string;
    email?: string;
    document?: string;
    postal_code: string;
    address: string;
    number: string;
    complement?: string;
    district: string;
    city: string;
    state_abbr: string;
    country_id?: string;
  };
  products: Array<{ name: string; quantity: number; unitary_value: number }>;
  volumes: Array<{ height: number; width: number; length: number; weight: number }>;
  options: {
    insurance_value: number;
    receipt?: boolean;
    own_hand?: boolean;
    reverse?: boolean;
    non_commercial?: boolean;
    invoice?: { key: string } | null;
  };
}

export interface MeShipmentResult {
  externalId: string;
  trackingCode: string | null;
  status: string;
  printUrl?: string | null;
  raw: unknown;
}

const PROD_URL = "https://melhorenvio.com.br";
const SANDBOX_URL = "https://sandbox.melhorenvio.com.br";

export class MelhorEnvioProvider {
  readonly id = "melhorenvio";
  private cfg: MeConfig;
  private sandbox: boolean;
  /**
   * Callback chamado quando o token é atualizado, para persistir os novos
   * tokens em `integrations.config`. Server-side only.
   */
  private onTokenRefreshed?: (newCfg: Partial<MeConfig>) => Promise<void>;

  constructor(cfg: MeConfig, sandbox: boolean, onTokenRefreshed?: (c: Partial<MeConfig>) => Promise<void>) {
    if (!cfg.access_token) throw new Error("Melhor Envio: access_token ausente");
    this.cfg = cfg;
    this.sandbox = sandbox;
    this.onTokenRefreshed = onTokenRefreshed;
  }

  private baseUrl(): string {
    return this.sandbox ? SANDBOX_URL : PROD_URL;
  }

  private headers(): Record<string, string> {
    const ua = this.cfg.user_agent ?? "Lovable Store (contato@example.com)";
    return {
      Authorization: `Bearer ${this.cfg.access_token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
      "User-Agent": ua,
    };
  }

  /**
   * Refresca o token se faltar menos de 1 dia para expirar.
   * Requer client_id, client_secret e refresh_token configurados.
   */
  async refreshTokenIfNeeded(): Promise<void> {
    if (!this.cfg.refresh_token || !this.cfg.client_id || !this.cfg.client_secret) return;
    const exp = this.cfg.token_expires_at ? new Date(this.cfg.token_expires_at).getTime() : 0;
    const oneDayMs = 24 * 60 * 60 * 1000;
    if (exp - Date.now() > oneDayMs) return;

    const res = await fetch(`${this.baseUrl()}/oauth/token`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": this.cfg.user_agent ?? "Lovable Store",
      },
      body: JSON.stringify({
        grant_type: "refresh_token",
        client_id: this.cfg.client_id,
        client_secret: this.cfg.client_secret,
        refresh_token: this.cfg.refresh_token,
      }),
    });
    const text = await res.text();
    let body: { access_token?: string; refresh_token?: string; expires_in?: number; error?: string } = {};
    try { body = text ? JSON.parse(text) : {}; } catch { /* ignore */ }
    if (!res.ok || !body.access_token) {
      throw new Error(`Melhor Envio refresh: ${body.error ?? `HTTP ${res.status}`}`);
    }

    const now = Date.now();
    const token_expires_at = new Date(now + (body.expires_in ?? 60 * 60 * 24 * 30) * 1000).toISOString();
    const refresh_token_expires_at = new Date(now + 45 * 24 * 60 * 60 * 1000).toISOString();

    this.cfg = {
      ...this.cfg,
      access_token: body.access_token,
      refresh_token: body.refresh_token ?? this.cfg.refresh_token,
      token_expires_at,
      refresh_token_expires_at,
    };
    if (this.onTokenRefreshed) {
      await this.onTokenRefreshed({
        access_token: this.cfg.access_token,
        refresh_token: this.cfg.refresh_token,
        token_expires_at: this.cfg.token_expires_at,
        refresh_token_expires_at: this.cfg.refresh_token_expires_at,
      });
    }
  }

  private async req<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
    await this.refreshTokenIfNeeded();
    const res = await fetch(`${this.baseUrl()}${path}`, {
      ...init,
      headers: { ...this.headers(), ...(init.headers as Record<string, string> | undefined) },
    });
    const text = await res.text();
    let body: unknown = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    if (!res.ok) {
      const m = (body as { message?: string; error?: string } | null);
      const msg = m?.message ?? m?.error ?? `Melhor Envio HTTP ${res.status}`;
      const err = new Error(`Melhor Envio: ${msg}`);
      (err as unknown as { raw?: unknown }).raw = body;
      throw err;
    }
    return body as T;
  }

  async healthCheck(): Promise<{ ok: boolean; message: string }> {
    try {
      const me = await this.req<{ id?: number; firstname?: string; email?: string }>("/api/v2/me");
      return { ok: true, message: `Conectado${me?.firstname ? ` como ${me.firstname}` : ""}` };
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : "Falha" };
    }
  }

  async quoteShipping(input: MeQuoteInput): Promise<MeQuote[]> {
    const from = (input.from_postal_code ?? this.cfg.from_postal_code ?? "").replace(/\D/g, "");
    const to = input.to_postal_code.replace(/\D/g, "");
    if (!from) throw new Error("CEP de origem não configurado");
    if (to.length !== 8) throw new Error("CEP de destino inválido");

    const body = {
      from: { postal_code: from },
      to: { postal_code: to },
      products: input.products.map((p) => ({
        id: p.id,
        width: Number(p.width.toFixed(2)),
        height: Number(p.height.toFixed(2)),
        length: Number(p.length.toFixed(2)),
        weight: Number(p.weight.toFixed(3)),
        insurance_value: Number(p.insurance_value.toFixed(2)),
        quantity: p.quantity,
      })),
    };

    const data = await this.req<Array<{
      id: number; name: string;
      company: { id: number; name: string; picture?: string | null };
      price: string | number; custom_price?: string | number | null;
      delivery_time: number;
      delivery_range?: { min: number; max: number };
      error?: string | null;
    }>>("/api/v2/me/shipment/calculate", { method: "POST", body: JSON.stringify(body) });

    return data.map((q) => ({
      id: q.id,
      name: q.name,
      company: q.company,
      price: Number(q.custom_price ?? q.price ?? 0),
      custom_price: q.custom_price != null ? Number(q.custom_price) : null,
      delivery_time: q.delivery_time,
      delivery_range: q.delivery_range,
      error: q.error ?? null,
      raw: q,
    })).filter((q) => !q.error);
  }

  /**
   * Insere o frete no carrinho ME. Retorna o id do shipment para checkout/etiqueta.
   * Fluxo: cart -> checkout -> generate -> print.
   */
  async buyLabel(input: MeBuyInput): Promise<MeShipmentResult> {
    const cartBody = {
      service: input.serviceId,
      from: input.from,
      to: input.to,
      products: input.products,
      volumes: input.volumes,
      options: {
        insurance_value: input.options.insurance_value,
        receipt: input.options.receipt ?? false,
        own_hand: input.options.own_hand ?? false,
        reverse: input.options.reverse ?? false,
        non_commercial: input.options.non_commercial ?? true,
        invoice: input.options.invoice ?? null,
      },
    };

    const cartRes = await this.req<{ id: string; protocol?: string; status?: string }>(
      "/api/v2/me/cart",
      { method: "POST", body: JSON.stringify(cartBody) },
    );

    // checkout = paga com saldo da carteira ME
    await this.req("/api/v2/me/shipment/checkout", {
      method: "POST",
      body: JSON.stringify({ orders: [cartRes.id] }),
    });

    // generate = gera autorização da etiqueta
    await this.req("/api/v2/me/shipment/generate", {
      method: "POST",
      body: JSON.stringify({ orders: [cartRes.id] }),
    });

    // print = retorna URL do PDF
    let printUrl: string | null = null;
    try {
      const printRes = await this.req<{ url?: string }>("/api/v2/me/shipment/print", {
        method: "POST",
        body: JSON.stringify({ mode: "private", orders: [cartRes.id] }),
      });
      printUrl = printRes?.url ?? null;
    } catch { /* etiqueta pode ser gerada depois */ }

    // status atualizado
    const status = await this.getShipmentStatus(cartRes.id);

    return {
      externalId: cartRes.id,
      trackingCode: status.trackingCode,
      status: status.status,
      printUrl,
      raw: { cart: cartRes, status: status.raw },
    };
  }

  async getShipmentStatus(externalId: string): Promise<MeShipmentResult> {
    const data = await this.req<Record<string, {
      id: string; status?: string; tracking?: string | null; melhorenvio_tracking?: string | null;
      self_tracking?: string | null; protocol?: string;
    }>>("/api/v2/me/shipment/tracking", {
      method: "POST",
      body: JSON.stringify({ orders: [externalId] }),
    });
    const o = data[externalId] ?? Object.values(data)[0];
    return {
      externalId,
      trackingCode: o?.tracking ?? o?.melhorenvio_tracking ?? o?.self_tracking ?? null,
      status: o?.status ?? "unknown",
      printUrl: null,
      raw: o ?? data,
    };
  }
}
