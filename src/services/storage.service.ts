// storage.service — ÚNICO ponto de upload da aplicação.
// Nenhuma URL externa pode ser salva no banco; sempre bucket + path.
import { db } from "./_client";

export type PublicBucket =
  | "product-images"
  | "category-images"
  | "brand-logos"
  | "banners"
  | "blog-media"
  | "store-assets"
  | "user-avatars";

export type PrivateBucket = "shipping-labels" | "invoices" | "imports";

export type BucketName = PublicBucket | PrivateBucket;

export const PUBLIC_BUCKETS: PublicBucket[] = [
  "product-images",
  "category-images",
  "brand-logos",
  "banners",
  "blog-media",
  "store-assets",
  "user-avatars",
];

export interface UploadParams {
  bucket: BucketName;
  /** Ex: "products/{id}" — o filename é gerado automaticamente. */
  prefix: string;
  file: File | Blob;
  filename?: string;
  upsert?: boolean;
}

export interface UploadResult {
  bucket: BucketName;
  path: string;
  filename: string;
  mime_type: string;
  size: number;
}

function sanitize(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
}

export function buildObjectPath(prefix: string, filename: string): string {
  const cleanPrefix = prefix.replace(/^\/+|\/+$/g, "");
  return `${cleanPrefix}/${Date.now()}-${sanitize(filename)}`;
}

export async function uploadFile(params: UploadParams): Promise<UploadResult> {
  const filename = params.filename
    ?? (params.file instanceof File ? params.file.name : "upload.bin");
  const path = buildObjectPath(params.prefix, filename);
  const contentType = (params.file as File).type || "application/octet-stream";
  const size = params.file.size;

  const { error } = await db.storage
    .from(params.bucket)
    .upload(path, params.file, { upsert: params.upsert ?? false, contentType });
  if (error) throw new Error(error.message);

  return { bucket: params.bucket, path, filename, mime_type: contentType, size };
}

export async function removeFile(bucket: BucketName, path: string): Promise<void> {
  const { error } = await db.storage.from(bucket).remove([path]);
  if (error) throw new Error(error.message);
}

export function getPublicUrl(bucket: PublicBucket, path: string): string {
  return `/api/public/media?bucket=${encodeURIComponent(bucket)}&path=${encodeURIComponent(path)}`;
}

export async function createSignedUrl(
  bucket: BucketName,
  path: string,
  expiresInSeconds = 3600,
): Promise<string> {
  const { data, error } = await db.storage.from(bucket).createSignedUrl(path, expiresInSeconds);
  if (error) throw new Error(error.message);
  return data.signedUrl as string;
}
