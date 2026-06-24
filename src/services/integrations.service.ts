// integrations.service
import type {
  Integration,
  IntegrationProvider,
  ConnectionTestResult,
} from "@/types/integrations";
import type { PaymentProvider } from "@/integrations/payment/PaymentProvider";
import type { ShippingProvider } from "@/integrations/shipping/ShippingProvider";
import { db } from "./_client";
import { unwrap } from "./_helpers";

export async function listIntegrations(): Promise<Integration[]> {
  const res = await db.from("integrations").select("*").order("provider");
  return unwrap<Integration[]>(res);
}

export async function getIntegration(provider: IntegrationProvider): Promise<Integration | null> {
  const res = await db.from("integrations").select("*").eq("provider", provider).maybeSingle();
  return res.data ?? null;
}

export async function saveIntegrationConfig(
  provider: IntegrationProvider,
  patch: Partial<Pick<Integration, "enabled" | "sandbox" | "config">>,
): Promise<Integration> {
  const res = await db.from("integrations").update(patch).eq("provider", provider).select().single();
  return unwrap<Integration>(res);
}

export async function recordConnectionTest(
  provider: IntegrationProvider,
  result: ConnectionTestResult,
): Promise<void> {
  await db.from("integrations").update({
    last_connection_test: new Date().toISOString(),
    last_connection_status: result.status,
    last_error: result.error ?? null,
  }).eq("provider", provider);
}

/**
 * Testa conexão. A chamada real ao provider acontece num server function
 * (próxima fase) — aqui apenas registramos o resultado.
 */
export async function testIntegration(
  provider: IntegrationProvider,
  result: ConnectionTestResult,
): Promise<ConnectionTestResult> {
  await recordConnectionTest(provider, result);
  return result;
}

// -------------------------------------------------------------------
// Factories — escolhem a implementação concreta a partir da config.
// As implementações concretas (MercadoPago, MelhorEnvio) serão
// adicionadas numa fase futura em src/integrations/payment/* e
// src/integrations/shipping/*.
// -------------------------------------------------------------------
export async function getPaymentProvider(): Promise<PaymentProvider | null> {
  const integration = await getIntegration("mercadopago");
  if (!integration || !integration.enabled) return null;
  // TODO: instanciar provider concreto (ex: new MercadoPagoProvider(integration.config))
  return null;
}

export async function getShippingProvider(): Promise<ShippingProvider | null> {
  const integration = await getIntegration("melhorenvio");
  if (!integration || !integration.enabled) return null;
  // TODO: instanciar provider concreto (ex: new MelhorEnvioProvider(integration.config))
  return null;
}
