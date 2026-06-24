# DEPLOY — Loja Virtual

## Variáveis de ambiente obrigatórias

### Cliente (Vite)
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_PROJECT_ID`

### Servidor
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — service_role key (Supabase → Project Settings → API). **Nunca expor no client.** Sem ela, checkout/webhooks/admin falham.
- `PUBLIC_BASE_URL` — URL pública final da loja (ex.: `https://loja-cliente.vercel.app`). Sem ela, o Mercado Pago NÃO recebe webhook e o Pix fica pendente eternamente.

## Passos de deploy

1. Criar projeto Supabase e rodar `supabase/schema.sql`.
2. Rodar `scripts/setup-storage-buckets.ts` (se permitido) ou criar manualmente os buckets: `product-images`, `category-images`, `brand-logos`, `banners`.
3. Rodar `scripts/setup-store.ts` para popular `home_settings`, `store_settings`, `theme_settings`, `shipping_settings`, `payment_settings`, `seo_settings`.
4. Subir o app na Vercel (ou similar) preenchendo todas as variáveis acima.
5. Definir `PUBLIC_BASE_URL` para a URL pública definitiva ANTES de configurar integrações.
6. Configurar integrações em `/admin/integracoes`:
   - **Mercado Pago**: access_token + webhook_secret. Webhook = `${PUBLIC_BASE_URL}/api/public/webhooks/mercadopago`.
   - **Melhor Envio**: OAuth (callback `${PUBLIC_BASE_URL}/api/public/webhooks/melhorenvio`).
7. Criar o primeiro admin: cadastrar usuário, abrir `/admin` e chamar `claim_first_admin()` (botão na tela de setup).

## Verificação rápida
- `/api/public/media?bucket=product-images&path=<arquivo>` deve retornar 200.
- `/api/public/webhooks/mercadopago` deve responder 200 a um POST de teste.
- Cadastro de usuário deve criar/linkar registro em `public.customers` automaticamente.
