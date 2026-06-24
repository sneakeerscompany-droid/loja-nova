// @lovable.dev/vite-tanstack-config wraps tanstackStart + nitro.
// We force the Vercel preset so `vite build` produces `.vercel/output/`
// (Build Output API v3) which Vercel auto-detects.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  nitro: {
    preset: "vercel",
    // Let Nitro pick the default Node runtime for Vercel serverless functions.
  },
});
