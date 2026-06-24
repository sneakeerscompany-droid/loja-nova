/**
 * Auditoria completa da loja — prova que a replicação está pronta para uso.
 *
 * Uso:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run audit:store
 *
 * Verifica banco (tabelas, enums, funções, triggers, RLS), storage (buckets),
 * seeds (settings + feature_flags + customer_groups) e integrações.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const EXPECTED_TABLES = [
  "profiles","user_roles","store_settings","theme_settings","seo_settings",
  "payment_settings","shipping_settings","home_settings","integrations",
  "categories","brands",
  "products","product_images","product_videos","product_variations",
  "product_variation_options","product_variants","product_variant_options",
  "product_attributes","inventory_movements",
  "stock_alerts","customers","customer_addresses","customer_groups",
  "customer_group_members","customer_tags","customer_notes","orders",
  "order_items","order_status_history","payments","payment_transactions",
  "shipments","banners","pages","coupons","testimonials","feature_flags",
  "webhook_logs","system_errors","audit_logs",
];


const EXPECTED_ENUMS = [
  "app_role","order_status","payment_method","inventory_reason",
  "variation_type","coupon_type","integration_provider",
];

const EXPECTED_FUNCTIONS = [
  "set_updated_at","has_role","is_staff","handle_new_user","claim_first_admin",
  "apply_inventory_movement","generate_order_number","log_order_status_change",
  "validate_coupon","audit_row",
];

const EXPECTED_TRIGGERS = [
  "on_auth_user_created","trg_profiles_updated","trg_store_settings_updated",
  "trg_theme_settings_updated","trg_seo_settings_updated",
  "trg_payment_settings_updated","trg_shipping_settings_updated",
  "trg_home_settings_updated",
  "trg_integrations_updated","trg_categories_updated","trg_brands_updated",
  "trg_products_updated","trg_apply_inventory","trg_customers_updated",
  "trg_customer_addresses_updated","trg_customer_groups_updated",
  "trg_customer_notes_updated","trg_orders_number","trg_orders_status_log",
  "trg_orders_updated","trg_payments_updated","trg_shipments_updated",
  "trg_banners_updated","trg_pages_updated","trg_coupons_updated",
  "trg_testimonials_updated","trg_audit_integrations",
  "trg_audit_payment_settings","trg_audit_shipping_settings",
  "trg_audit_user_roles","trg_audit_products","trg_audit_orders",
];

const BUCKETS: { id: string; public: boolean }[] = [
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

const SINGLETONS = [
  "store_settings","theme_settings","seo_settings",
  "payment_settings","shipping_settings","home_settings",
] as const;

const INTEGRATIONS = ["mercadopago","melhorenvio","meta_pixel","ga4"] as const;

const FEATURE_FLAGS = [
  "enable_blog","enable_reviews","enable_coupons","enable_whatsapp_checkout",
  "enable_importer","enable_abandoned_cart",
];

const CUSTOMER_GROUPS = ["vip","recurring","new","inactive"];

type SectionResult = { name: string; ok: boolean; issues: string[] };
const sections: SectionResult[] = [];

function section(name: string, issues: string[]) {
  sections.push({ name, ok: issues.length === 0, issues });
  const icon = issues.length === 0 ? "✅" : "❌";
  console.log(`\n${icon} ${name}`);
  for (const i of issues) console.log(`   - ${i}`);
}

async function rpcSql(supabase: SupabaseClient, sql: string) {
  // usa a Data API: tudo é feito via select() do PostgREST nas information_schema/pg_catalog
  // mas information_schema não é exposta — então usamos endpoints específicos onde possível.
  // Fallback: como service_role bypassa RLS, podemos consultar pg_catalog via rpc se houver função.
  // Aqui evitamos rpc — fazemos as verificações usando endpoints disponíveis.
  throw new Error("not used");
}

async function checkDatabase(supabase: SupabaseClient) {
  const issues: string[] = [];

  // Tabelas — head request em cada uma; 42P01 = não existe.
  for (const t of EXPECTED_TABLES) {
    const { error } = await supabase
      .from(t as never)
      .select("*", { head: true, count: "exact" });
    if (error && error.code === "42P01") issues.push(`tabela ausente: ${t}`);
    else if (error) issues.push(`erro em ${t}: ${error.message}`);
  }

  // Colunas críticas de variant_id e color_hex
  const colChecks: Array<{ table: string; col: string }> = [
    { table: "order_items", col: "variant_id" },
    { table: "inventory_movements", col: "variant_id" },
    { table: "product_variation_options", col: "color_hex" },
  ];
  for (const c of colChecks) {
    const { error } = await supabase.from(c.table as never).select(c.col).limit(1);
    if (error && /column .* does not exist/i.test(error.message)) {
      issues.push(`coluna ausente: ${c.table}.${c.col}`);
    }
  }


  // Enums, funções, triggers, RLS: precisam de SQL direto.
  // Tentamos via PostgREST RPC genérica `exec_sql` — se não existir, registramos como aviso.
  const sql = `
    select
      (select coalesce(array_agg(typname), '{}') from pg_type
        where typnamespace = 'public'::regnamespace and typtype='e') as enums,
      (select coalesce(array_agg(proname), '{}') from pg_proc
        where pronamespace = 'public'::regnamespace) as functions,
      (select coalesce(array_agg(tgname), '{}') from pg_trigger
        where not tgisinternal) as triggers,
      (select coalesce(array_agg(relname), '{}') from pg_class c
        join pg_namespace n on n.oid=c.relnamespace
        where n.nspname='public' and c.relkind='r' and not c.relrowsecurity) as no_rls;
  `;
  const { data, error } = await (supabase.rpc as any)("exec_sql", { query: sql });
  if (error || !data) {
    issues.push(
      "verificação de enums/funções/triggers/RLS pulada (rpc exec_sql ausente — opcional)",
    );
  } else {
    const row = Array.isArray(data) ? data[0] : data;
    const enums: string[] = row.enums ?? [];
    const fns: string[] = row.functions ?? [];
    const trgs: string[] = row.triggers ?? [];
    const noRls: string[] = row.no_rls ?? [];

    for (const e of EXPECTED_ENUMS)
      if (!enums.includes(e)) issues.push(`enum ausente: ${e}`);
    for (const f of EXPECTED_FUNCTIONS)
      if (!fns.includes(f)) issues.push(`função ausente: ${f}`);
    for (const tr of EXPECTED_TRIGGERS)
      if (!trgs.includes(tr)) issues.push(`trigger ausente: ${tr}`);
    for (const t of EXPECTED_TABLES)
      if (noRls.includes(t)) issues.push(`RLS desabilitado em ${t}`);
  }

  section("Banco", issues);
}

async function checkBuckets(supabase: SupabaseClient) {
  const issues: string[] = [];
  const { data, error } = await supabase.storage.listBuckets();
  if (error) {
    section("Buckets", [`erro ao listar: ${error.message}`]);
    return;
  }
  const byId = new Map(data?.map((b) => [b.id, b]) ?? []);
  for (const spec of BUCKETS) {
    const cur = byId.get(spec.id);
    if (!cur) {
      issues.push(`faltando bucket ${spec.id}`);
      continue;
    }
    if (cur.public !== spec.public) {
      issues.push(
        `bucket ${spec.id} deveria ser ${spec.public ? "público" : "privado"}`,
      );
    }
  }
  section("Buckets", issues);
}

async function checkSeeds(supabase: SupabaseClient) {
  const issues: string[] = [];

  for (const table of SINGLETONS) {
    const { data, error } = await supabase
      .from(table)
      .select("id")
      .eq("id", 1)
      .maybeSingle();
    if (error) issues.push(`${table}: ${error.message}`);
    else if (!data) issues.push(`singleton ausente: ${table} (id=1)`);
  }

  const { data: flags, error: flagErr } = await supabase
    .from("feature_flags")
    .select("key");
  if (flagErr) issues.push(`feature_flags: ${flagErr.message}`);
  else {
    const set = new Set((flags ?? []).map((f: any) => f.key));
    for (const k of FEATURE_FLAGS)
      if (!set.has(k)) issues.push(`faltando feature_flag ${k}`);
  }

  const { data: groups, error: grpErr } = await supabase
    .from("customer_groups")
    .select("slug");
  if (grpErr) issues.push(`customer_groups: ${grpErr.message}`);
  else {
    const set = new Set((groups ?? []).map((g: any) => g.slug));
    for (const s of CUSTOMER_GROUPS)
      if (!set.has(s)) issues.push(`faltando customer_group ${s}`);
  }

  section("Seeds", issues);
}

async function checkIntegrations(supabase: SupabaseClient) {
  const issues: string[] = [];
  const { data, error } = await supabase
    .from("integrations")
    .select("provider");
  if (error) {
    section("Integrações", [error.message]);
    return;
  }
  const set = new Set((data ?? []).map((r: any) => r.provider));
  for (const p of INTEGRATIONS)
    if (!set.has(p)) issues.push(`faltando integração ${p}`);
  section("Integrações", issues);
}

async function main() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("❌ SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY obrigatórios.");
    process.exit(1);
  }
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log("🔎 Auditoria da loja\n====================");
  await checkDatabase(supabase);
  await checkBuckets(supabase);
  await checkSeeds(supabase);
  await checkIntegrations(supabase);

  console.log("\n========== Relatório final ==========");
  let allOk = true;
  for (const s of sections) {
    console.log(`${s.ok ? "✅" : "❌"} ${s.name} ${s.ok ? "OK" : "com pendências"}`);
    if (!s.ok) allOk = false;
  }
  console.log("=====================================");
  if (allOk) {
    console.log("🎉 Loja auditada com sucesso — pronta para uso.");
    process.exit(0);
  } else {
    console.log("⚠️  Pendências encontradas — rode `npm run setup:store` ou corrija manualmente.");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("❌ Erro inesperado:", err);
  process.exit(1);
});
