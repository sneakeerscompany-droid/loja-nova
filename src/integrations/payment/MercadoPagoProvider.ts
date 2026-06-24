// Provider Mercado Pago — usado APENAS em código server-side
// (server functions e webhook routes). Nunca importar de componente
// ou rota client-side: usa Access Token sigiloso.

export type MpMethod = "pix" | "card" | "boleto";

export interface MpPayer {
  email: string;
  first_name?: string;
  last_name?: string;
  identification?: { type: "CPF" | "CNPJ"; number: string };
}

export interface MpItem {
  id: string;
  title: string;
  quantity: number;
  unit_price: number;
}

export interface MpCreateInput {
  orderId: string;
  orderNumber: string;
  method: MpMethod;
  amount: number;
  description: string;
  items: MpItem[];
  payer: MpPayer;
  notificationUrl?: string;
  externalReference?: string;
}

export interface MpPaymentResult {
  externalId: string;
  status: string; // pending|approved|in_process|rejected|cancelled|refunded|charged_back
  statusDetail?: string | null;
  checkoutUrl?: string | null;
  qrCode?: string | null;
  qrCodeBase64?: string | null;
  externalReference?: string | null;
  method?: string | null;
  raw: unknown;
}

export interface MpPreferenceInput {
  orderId: string;
  orderNumber: string;
  amount: number;
  description: string;
  items: MpItem[];
  payer: MpPayer;
  notificationUrl: string;
  backUrls: { success: string; pending: string; failure: string };
  externalReference: string;
}

export interface MpPreferenceResult {
  id: string;
  initPoint: string;
  sandboxInitPoint: string;
  raw: unknown;
}

export interface MpConfig {
  accessToken: string;
  publicKey?: string;
  webhookSecret?: string;
  sandbox: boolean;
}

const MP_API = "https://api.mercadopago.com";

export class MercadoPagoProvider {
  readonly id = "mercadopago";

  constructor(private readonly cfg: MpConfig) {
    if (!cfg.accessToken) throw new Error("Mercado Pago: access_token ausente");
  }

  private async req<T = unknown>(
    path: string,
    init: RequestInit & { idempotency?: string } = {},
  ): Promise<T> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.cfg.accessToken}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (init.idempotency) headers["X-Idempotency-Key"] = init.idempotency;

    const res = await fetch(`${MP_API}${path}`, { ...init, headers });
    const text = await res.text();
    let body: unknown = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    if (!res.ok) {
      const msg = (body as { message?: string } | null)?.message ?? `MP HTTP ${res.status}`;
      const err = new Error(`Mercado Pago: ${msg}`);
      (err as unknown as { raw?: unknown }).raw = body;
      throw err;
    }
    return body as T;
  }

  async healthCheck(): Promise<{ ok: boolean; message: string }> {
    try {
      // /users/me requer Access Token válido
      const me = await this.req<{ id?: number; nickname?: string }>("/users/me");
      return { ok: true, message: `Conectado${me?.nickname ? ` como ${me.nickname}` : ""}` };
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : "Falha desconhecida" };
    }
  }

  async createPayment(input: MpCreateInput): Promise<MpPaymentResult> {
    if (input.method === "card") {
      throw new Error("Pagamento por cartão ainda não suportado. Use Pix ou Boleto.");
    }

    const body: Record<string, unknown> = {
      transaction_amount: Number(input.amount.toFixed(2)),
      description: input.description,
      external_reference: input.externalReference ?? input.orderNumber,
      payer: {
        email: input.payer.email,
        first_name: input.payer.first_name,
        last_name: input.payer.last_name,
        ...(input.payer.identification ? { identification: input.payer.identification } : {}),
      },
      metadata: { order_id: input.orderId, order_number: input.orderNumber },
    };

    if (input.notificationUrl) body.notification_url = input.notificationUrl;

    if (input.method === "pix") {
      body.payment_method_id = "pix";
    } else if (input.method === "boleto") {
      body.payment_method_id = "bolbradesco";
    }

    const data = await this.req<{
      id: number | string;
      status: string;
      status_detail?: string;
      point_of_interaction?: {
        transaction_data?: { qr_code?: string; qr_code_base64?: string; ticket_url?: string };
      };
      transaction_details?: { external_resource_url?: string };
    }>("/v1/payments", {
      method: "POST",
      body: JSON.stringify(body),
      idempotency: `order-${input.orderId}-${input.method}`,
    });

    const tx = data.point_of_interaction?.transaction_data;
    const ticket = data.transaction_details?.external_resource_url ?? tx?.ticket_url ?? null;

    return {
      externalId: String(data.id),
      status: data.status,
      statusDetail: data.status_detail ?? null,
      checkoutUrl: ticket,
      qrCode: tx?.qr_code ?? null,
      qrCodeBase64: tx?.qr_code_base64 ?? null,
      raw: data,
    };
  }

  async getPaymentStatus(externalId: string): Promise<MpPaymentResult> {
    const data = await this.req<{
      id: number | string;
      status: string;
      status_detail?: string;
      external_reference?: string;
      payment_method_id?: string;
      payment_type_id?: string;
      point_of_interaction?: {
        transaction_data?: { qr_code?: string; qr_code_base64?: string; ticket_url?: string };
      };
      transaction_details?: { external_resource_url?: string };
    }>(`/v1/payments/${encodeURIComponent(externalId)}`);

    const tx = data.point_of_interaction?.transaction_data;
    return {
      externalId: String(data.id),
      status: data.status,
      statusDetail: data.status_detail ?? null,
      checkoutUrl: data.transaction_details?.external_resource_url ?? tx?.ticket_url ?? null,
      qrCode: tx?.qr_code ?? null,
      qrCodeBase64: tx?.qr_code_base64 ?? null,
      externalReference: data.external_reference ?? null,
      method: data.payment_type_id ?? data.payment_method_id ?? null,
      raw: data,
    };
  }

  async createPreference(input: MpPreferenceInput): Promise<MpPreferenceResult> {
    const body = {
      items: input.items.length > 0 ? input.items.map((it) => ({
        id: it.id,
        title: it.title,
        quantity: it.quantity,
        unit_price: Number(it.unit_price.toFixed(2)),
        currency_id: "BRL",
      })) : [{
        id: input.orderId,
        title: input.description,
        quantity: 1,
        unit_price: Number(input.amount.toFixed(2)),
        currency_id: "BRL",
      }],
      payer: {
        email: input.payer.email,
        name: input.payer.first_name,
        surname: input.payer.last_name,
        ...(input.payer.identification ? { identification: input.payer.identification } : {}),
      },
      external_reference: input.externalReference,
      notification_url: input.notificationUrl,
      back_urls: input.backUrls,
      auto_return: "approved",
      metadata: { order_id: input.orderId, order_number: input.orderNumber },
      statement_descriptor: input.description.slice(0, 22),
    };

    const data = await this.req<{
      id: string;
      init_point: string;
      sandbox_init_point: string;
    }>("/checkout/preferences", {
      method: "POST",
      body: JSON.stringify(body),
    });

    return {
      id: String(data.id),
      initPoint: data.init_point,
      sandboxInitPoint: data.sandbox_init_point,
      raw: data,
    };
  }
}

// ---------------------------------------------------------------------------
// Helpers de webhook
// ---------------------------------------------------------------------------

/**
 * Valida assinatura `x-signature` do Mercado Pago.
 * Formato do header: `ts=TS,v1=HASH`
 * Manifest: `id:DATA_ID;request-id:X-REQUEST-ID;ts:TS;`
 * HMAC-SHA256 com webhook_secret.
 */
export async function verifyMpSignature(args: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string;
  secret: string;
}): Promise<boolean> {
  if (!args.xSignature || !args.secret || !args.dataId) return false;

  const parts = args.xSignature.split(",").map((p) => p.trim());
  const ts = parts.find((p) => p.startsWith("ts="))?.slice(3);
  const v1 = parts.find((p) => p.startsWith("v1="))?.slice(3);
  if (!ts || !v1) return false;

  const manifest = `id:${args.dataId};request-id:${args.xRequestId ?? ""};ts:${ts};`;

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(args.secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(manifest));
  const expected = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  // Comparação em tempo constante
  if (expected.length !== v1.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ v1.charCodeAt(i);
  return diff === 0;
}
