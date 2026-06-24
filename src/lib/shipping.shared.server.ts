// Helpers server-only para construir um MelhorEnvioProvider com credenciais
// vindas de `integrations` e persistir refresh de token.
// NUNCA importar de código client-side.

import { MelhorEnvioProvider, type MeConfig } from "@/integrations/shipping/MelhorEnvioProvider";

export async function getMelhorEnvioProvider(): Promise<{
  provider: MelhorEnvioProvider;
  sandbox: boolean;
  cfg: MeConfig;
} | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: integ } = await supabaseAdmin
    .from("integrations")
    .select("enabled, sandbox, config")
    .eq("provider", "melhorenvio")
    .maybeSingle();
  if (!integ || !integ.enabled) return null;
  const cfg = (integ.config ?? {}) as unknown as MeConfig;
  if (!cfg.access_token) return null;

  const provider = new MelhorEnvioProvider(cfg, !!integ.sandbox, async (patch) => {
    const merged = { ...cfg, ...patch };
    await supabaseAdmin.from("integrations").update({ config: merged as never }).eq("provider", "melhorenvio");
  });

  // antes de qualquer requisição, garante refresh se necessário
  await provider.refreshTokenIfNeeded();

  return { provider, sandbox: !!integ.sandbox, cfg };
}

export async function logShippingError(source: string, message: string, ctx?: Record<string, unknown>) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.from("system_errors").insert({
    source,
    message,
    context: (ctx ?? {}) as never,
  });
}
