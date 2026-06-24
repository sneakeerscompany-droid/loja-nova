export type IntegrationProvider = "mercadopago" | "melhorenvio" | "meta_pixel" | "ga4";

export interface Integration {
  id: string;
  provider: IntegrationProvider;
  enabled: boolean;
  sandbox: boolean;
  config: Record<string, unknown>;
  last_connection_test: string | null;
  last_connection_status: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConnectionTestResult {
  ok: boolean;
  status: string;
  error?: string;
}
