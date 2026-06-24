/**
 * Resolve um par bucket/path em URL utilizável em <img>/<video>.
 *
 * - path local de demo (/demo/...) retorna direto.
 * - todo bucket/path real passa pelo proxy /api/public/media.
 *
 * Nota: esta workspace bloqueia buckets públicos (public_buckets_blocked),
 * portanto NÃO usamos /storage/v1/object/public/* — retorna 400. O proxy
 * em src/routes/api/public/media.ts faz download server-side respeitando
 * uma allowlist de buckets e devolve com cache headers.
 */
export function resolveMediaUrl(
  bucket: string | null | undefined,
  path: string | null | undefined,
): string | null {
  if (!bucket || !path) return null;
  if (path.startsWith("/demo/")) return path;
  const b = encodeURIComponent(bucket);
  const p = encodeURIComponent(path);
  return `/api/public/media?bucket=${b}&path=${p}`;
}

/**
 * Resolve um snapshot "bucket/path" salvo em order_items.image_snapshot.
 * Aceita também URL absoluta ou caminho /demo/.
 */
export function resolveSnapshotUrl(snapshot: string | null | undefined): string | null {
  if (!snapshot) return null;
  if (snapshot.startsWith("http://") || snapshot.startsWith("https://")) return snapshot;
  if (snapshot.startsWith("/")) return snapshot;
  const idx = snapshot.indexOf("/");
  if (idx <= 0) return null;
  const bucket = snapshot.slice(0, idx);
  const path = snapshot.slice(idx + 1);
  return resolveMediaUrl(bucket, path);
}
