import { toast as sonnerToast } from "sonner";

type ToastOpts = {
  title?: string;
  description?: string;
  variant?: "default" | "destructive";
};

/** Adapter shim around sonner with shadcn-style API. */
export function toast(opts: ToastOpts | string) {
  if (typeof opts === "string") return sonnerToast(opts);
  const { title = "", description, variant } = opts;
  if (variant === "destructive") return sonnerToast.error(title, { description });
  return sonnerToast(title, { description });
}
