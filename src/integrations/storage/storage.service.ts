// Ponto único de upload. Toda mídia DEVE passar por aqui.
// Implementação concreta será feita em uma fase futura (Supabase Storage).

export interface UploadInput {
  bucket: string;
  path: string;
  file: File | Blob;
  contentType?: string;
}

export interface UploadResult {
  bucket: string;
  path: string;
  publicUrl: string;
}

export interface StorageService {
  upload(input: UploadInput): Promise<UploadResult>;
  remove(bucket: string, path: string): Promise<void>;
  getPublicUrl(bucket: string, path: string): string;
}

export const storageService: StorageService = {
  async upload() {
    throw new Error("storageService.upload: não implementado nesta fase.");
  },
  async remove() {
    throw new Error("storageService.remove: não implementado nesta fase.");
  },
  getPublicUrl() {
    throw new Error("storageService.getPublicUrl: não implementado nesta fase.");
  },
};
