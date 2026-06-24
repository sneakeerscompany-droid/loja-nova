/**
 * Idempotent Supabase Storage bucket provisioning.
 *
 * Usage:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run setup:buckets
 *
 * Cria (ou atualiza) os 10 buckets do projeto, marcando público/privado
 * corretamente. Seguro para rodar várias vezes — não duplica buckets.
 */

import { createClient } from "@supabase/supabase-js";

type BucketSpec = {
  id: string;
  public: boolean;
  fileSizeLimit?: number;
  allowedMimeTypes?: string[];
};

const BUCKETS: BucketSpec[] = [
  // Públicos
  { id: "product-images", public: true },
  { id: "category-images", public: true },
  { id: "brand-logos", public: true },
  { id: "banners", public: true },
  { id: "blog-media", public: true },
  { id: "store-assets", public: true },
  { id: "user-avatars", public: true },
  // Privados
  { id: "shipping-labels", public: false },
  { id: "invoices", public: false },
  { id: "imports", public: false },
];

async function main() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error(
      "❌ SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios no ambiente.",
    );
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: existing, error: listError } =
    await supabase.storage.listBuckets();
  if (listError) {
    console.error("❌ Falha ao listar buckets:", listError.message);
    process.exit(1);
  }

  const existingById = new Map(existing?.map((b) => [b.id, b]) ?? []);
  let created = 0;
  let updated = 0;
  let unchanged = 0;

  for (const spec of BUCKETS) {
    const current = existingById.get(spec.id);

    if (!current) {
      const { error } = await supabase.storage.createBucket(spec.id, {
        public: spec.public,
        fileSizeLimit: spec.fileSizeLimit,
        allowedMimeTypes: spec.allowedMimeTypes,
      });
      if (error) {
        console.error(`❌ Erro ao criar ${spec.id}:`, error.message);
        process.exit(1);
      }
      console.log(
        `✅ Criado ${spec.id} (${spec.public ? "público" : "privado"})`,
      );
      created++;
      continue;
    }

    if (current.public !== spec.public) {
      const { error } = await supabase.storage.updateBucket(spec.id, {
        public: spec.public,
        fileSizeLimit: spec.fileSizeLimit,
        allowedMimeTypes: spec.allowedMimeTypes,
      });
      if (error) {
        console.error(`❌ Erro ao atualizar ${spec.id}:`, error.message);
        process.exit(1);
      }
      console.log(
        `🔄 Atualizado ${spec.id} → ${spec.public ? "público" : "privado"}`,
      );
      updated++;
      continue;
    }

    console.log(
      `• ${spec.id} já existe (${spec.public ? "público" : "privado"})`,
    );
    unchanged++;
  }

  console.log(
    `\nResumo: ${created} criados, ${updated} atualizados, ${unchanged} inalterados (total: ${BUCKETS.length}).`,
  );
}

main().catch((err) => {
  console.error("❌ Erro inesperado:", err);
  process.exit(1);
});
