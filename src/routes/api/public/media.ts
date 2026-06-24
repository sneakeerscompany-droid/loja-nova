import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

// Buckets cujo conteúdo pode ser servido publicamente (alinhado com a policy
// `public_buckets_read` em storage.objects). Por workspace policy, buckets
// não podem ser marcados public=true, então proxy-amos via este endpoint
// para que <img src> funcione sem assinar URLs no cliente.
const ALLOWED_BUCKETS = new Set([
  "product-images",
  "category-images",
  "brand-logos",
  "banners",
  "store-assets",
  "user-avatars",
]);

const CACHE_CONTROL = "public, max-age=3600, s-maxage=86400";

export const Route = createFileRoute("/api/public/media")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const url = new URL(request.url);
          const bucket = url.searchParams.get("bucket") ?? url.searchParams.get("b") ?? "";
          const rawPath = url.searchParams.get("path") ?? url.searchParams.get("p") ?? "";
          const path = normalizeStoragePath(bucket, rawPath);
          if (!bucket || !path) return new Response("missing params", { status: 400 });
          if (!ALLOWED_BUCKETS.has(bucket)) return new Response("bucket not allowed", { status: 403 });

          const SUPABASE_URL = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
          const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
          if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
            return new Response("storage not configured", { status: 500 });
          }

          // Client publishable: respeita RLS (policy `public_buckets_read`
          // permite anon SELECT nesses buckets). Não precisa de service-role.
          const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
            auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
          });

          const { data, error } = await supabase.storage.from(bucket).download(path);
          if (error || !data) {
            return new Response("not found", { status: 404 });
          }

          const buf = await data.arrayBuffer();
          const ext = path.split(".").pop()?.toLowerCase() ?? "";
          const byExt: Record<string, string> = {
            png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
            webp: "image/webp", gif: "image/gif", svg: "image/svg+xml",
            avif: "image/avif", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime",
          };
          const contentType = byExt[ext] || data.type || "application/octet-stream";

          return new Response(buf, {
            status: 200,
            headers: { "Content-Type": contentType, "Cache-Control": CACHE_CONTROL },
          });
        } catch (e) {
          console.error("[media] unhandled error", e);
          return new Response("internal error", { status: 500 });
        }
      },
    },
  },
});

function normalizeStoragePath(bucket: string, path: string): string {
  let clean = path.trim().replace(/^\/+/, "");
  const duplicatedPrefix = `${bucket}/`;
  if (bucket && clean.startsWith(duplicatedPrefix)) {
    clean = clean.slice(duplicatedPrefix.length);
  }
  return clean;
}
