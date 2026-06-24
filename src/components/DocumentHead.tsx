import { useEffect } from "react";
import { useStoreSettings, useSeoSettings } from "@/hooks/useAppSettings";
import { resolveMediaUrl } from "@/utils/media";

/** Sincroniza <title> e <link rel="icon"> com as settings da loja (client-side). */
export function DocumentHead() {
  const { data: store } = useStoreSettings();
  const { data: seo } = useSeoSettings();

  useEffect(() => {
    if (typeof document === "undefined") return;
    const title = seo?.meta_title?.trim() || store?.store_name?.trim();
    if (title) document.title = title;
  }, [seo?.meta_title, store?.store_name]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const href = resolveMediaUrl(store?.favicon_bucket, store?.favicon_path);
    if (!href) return;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = href;
  }, [store?.favicon_bucket, store?.favicon_path]);

  return null;
}
