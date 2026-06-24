import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadFile, type BucketName, type UploadResult } from "@/services/storage.service";

interface Props {
  bucket: BucketName;
  prefix: string;
  accept?: string;
  label?: string;
  onUploaded: (r: UploadResult) => void | Promise<void>;
}

/** Componente único de upload — usa SEMPRE storage.service. */
export function FileUploader({ bucket, prefix, accept, label = "Upload", onUploaded }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const result = await uploadFile({ bucket, prefix, file });
      await onUploaded(result);
      if (ref.current) ref.current.value = "";
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Input ref={ref} type="file" accept={accept} onChange={onPick} disabled={busy} />
        <Button type="button" variant="outline" disabled>
          {busy ? "Enviando…" : label}
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
