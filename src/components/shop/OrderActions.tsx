import { Link } from "@tanstack/react-router";
import { useStoreSettings } from "@/hooks/useAppSettings";

export function OrderActions({ orderNumber }: { orderNumber: string }) {
  const { data: store } = useStoreSettings();
  const phone = (store as any)?.whatsapp || (store as any)?.whatsapp_number || (store as any)?.contact_whatsapp;
  const waText = encodeURIComponent(`Olá! Sobre o pedido ${orderNumber}...`);
  const waUrl = phone ? `https://wa.me/${String(phone).replace(/\D/g, "")}?text=${waText}` : null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
      <Link
        to="/"
        className="rounded-md border px-4 py-2 text-sm hover:bg-muted"
      >
        ← Voltar para a loja
      </Link>
      {waUrl && (
        <a
          href={waUrl}
          target="_blank"
          rel="noreferrer"
          className="rounded-md px-4 py-2 text-sm font-medium text-white"
          style={{ background: "#25D366" }}
        >
          Falar no WhatsApp
        </a>
      )}
    </div>
  );
}
