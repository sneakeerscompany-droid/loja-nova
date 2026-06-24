/**
 * Setup completo da loja em um único comando.
 *
 * Uso:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run setup:store
 *
 * Etapas:
 *   1. Verificar conexão Supabase
 *   2. Verificar se o schema foi aplicado (tabelas essenciais)
 *   3. Verificar/criar os 10 buckets de Storage
 *   4. Garantir singletons (store/theme/seo/payment/shipping_settings)
 *   5. Garantir integrações (mercadopago, melhorenvio, meta_pixel, ga4)
 *   6. Relatório final
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type BucketSpec = { id: string; public: boolean };

const BUCKETS: BucketSpec[] = [
  { id: "product-images", public: true },
  { id: "category-images", public: true },
  { id: "brand-logos", public: true },
  { id: "banners", public: true },
  { id: "blog-media", public: true },
  { id: "store-assets", public: true },
  { id: "user-avatars", public: true },
  { id: "shipping-labels", public: false },
  { id: "invoices", public: false },
  { id: "imports", public: false },
];

const REQUIRED_TABLES = [
  "products",
  "categories",
  "brands",
  "orders",
  "customers",
  "store_settings",
  "theme_settings",
  "seo_settings",
  "payment_settings",
  "shipping_settings",
  "home_settings",
  "integrations",
  "user_roles",
];

const SINGLETONS = [
  "store_settings",
  "theme_settings",
  "seo_settings",
  "payment_settings",
  "shipping_settings",
  "home_settings",
] as const;

const INTEGRATIONS = [
  "mercadopago",
  "melhorenvio",
  "meta_pixel",
  "ga4",
] as const;

type Status = "ok" | "fail" | "skip";
type StepResult = { name: string; status: Status; detail?: string };

const results: StepResult[] = [];

function record(name: string, status: Status, detail?: string) {
  results.push({ name, status, detail });
  const icon = status === "ok" ? "✅" : status === "fail" ? "❌" : "•";
  console.log(`${icon} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function step1Connection(supabase: SupabaseClient) {
  console.log("\n▶ 1/6 Conexão Supabase");
  const { error } = await supabase
    .from("user_roles")
    .select("user_id", { count: "exact", head: true });
  if (error && error.code !== "42P01") {
    record("schema", "fail", `conexão falhou: ${error.message}`);
    return false;
  }
  record("conexão", "ok");
  return true;
}

async function step2Schema(supabase: SupabaseClient) {
  console.log("\n▶ 2/6 Schema");
  const missing: string[] = [];
  for (const table of REQUIRED_TABLES) {
    const { error } = await supabase
      .from(table)
      .select("*", { count: "exact", head: true });
    if (error && error.code === "42P01") missing.push(table);
    else if (error) {
      record("schema", "fail", `${table}: ${error.message}`);
      return false;
    }
  }
  if (missing.length) {
    record("schema", "fail", `tabelas ausentes: ${missing.join(", ")}`);
    return false;
  }
  record("schema", "ok", `${REQUIRED_TABLES.length} tabelas verificadas`);
  return true;
}

async function step3Buckets(supabase: SupabaseClient) {
  console.log("\n▶ 3/6 Buckets de Storage");
  const { data: existing, error } = await supabase.storage.listBuckets();
  if (error) {
    record("buckets", "fail", error.message);
    return false;
  }
  const byId = new Map(existing?.map((b) => [b.id, b]) ?? []);
  let created = 0;
  let fixed = 0;

  for (const spec of BUCKETS) {
    const current = byId.get(spec.id);
    if (!current) {
      const { error: cErr } = await supabase.storage.createBucket(spec.id, {
        public: spec.public,
      });
      if (cErr) {
        record("buckets", "fail", `${spec.id}: ${cErr.message}`);
        return false;
      }
      created++;
      continue;
    }
    if (current.public !== spec.public) {
      const { error: uErr } = await supabase.storage.updateBucket(spec.id, {
        public: spec.public,
      });
      if (uErr) {
        record("buckets", "fail", `${spec.id}: ${uErr.message}`);
        return false;
      }
      fixed++;
    }
  }
  record(
    "buckets",
    "ok",
    `${BUCKETS.length} ok (${created} criados, ${fixed} ajustados)`,
  );
  return true;
}

async function step4Singletons(supabase: SupabaseClient) {
  console.log("\n▶ 4/6 Singletons de settings");
  let created = 0;
  for (const table of SINGLETONS) {
    const { data, error } = await supabase
      .from(table)
      .select("id")
      .eq("id", 1)
      .maybeSingle();
    if (error) {
      record("settings", "fail", `${table}: ${error.message}`);
      return false;
    }
    if (!data) {
      const { error: insErr } = await supabase
        .from(table)
        .insert({ id: 1 });
      if (insErr) {
        record("settings", "fail", `${table}: ${insErr.message}`);
        return false;
      }
      created++;
    }
  }
  record(
    "settings",
    "ok",
    `${SINGLETONS.length} singletons ok (${created} criados)`,
  );
  return true;
}

async function step5Integrations(supabase: SupabaseClient) {
  console.log("\n▶ 5/6 Integrações");
  let created = 0;
  for (const provider of INTEGRATIONS) {
    const { data, error } = await supabase
      .from("integrations")
      .select("id")
      .eq("provider", provider)
      .maybeSingle();
    if (error) {
      record("integrations", "fail", `${provider}: ${error.message}`);
      return false;
    }
    if (!data) {
      const { error: insErr } = await supabase
        .from("integrations")
        .insert({ provider, enabled: false, sandbox: true, config: {} });
      if (insErr) {
        record("integrations", "fail", `${provider}: ${insErr.message}`);
        return false;
      }
      created++;
    }
  }
  record(
    "integrations",
    "ok",
    `${INTEGRATIONS.length} providers ok (${created} criados)`,
  );
  return true;
}

async function main() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error(
      "❌ SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios.",
    );
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const ok1 = await step1Connection(supabase);
  if (!ok1) return finish(1);
  const ok2 = await step2Schema(supabase);
  if (!ok2) return finish(1);
  const ok3 = await step3Buckets(supabase);
  if (!ok3) return finish(1);
  const ok4 = await step4Singletons(supabase);
  if (!ok4) return finish(1);
  const ok5 = await step5Integrations(supabase);
  if (!ok5) return finish(1);

  finish(0);
}

function finish(code: number) {
  console.log("\n========== Relatório final ==========");
  for (const r of results) {
    const icon = r.status === "ok" ? "✅" : r.status === "fail" ? "❌" : "•";
    console.log(`${icon} ${r.name}${r.detail ? ` — ${r.detail}` : ""}`);
  }
  console.log("=====================================");
  if (code === 0) console.log("🎉 Loja pronta para uso.");
  else console.log("⚠️  Setup interrompido — corrija os erros acima.");
  process.exit(code);
}

main().catch((err) => {
  console.error("❌ Erro inesperado:", err);
  process.exit(1);
});
