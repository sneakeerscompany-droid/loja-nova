# services/

Camada que conversa com o Supabase. Único lugar autorizado a importar
`@/integrations/supabase/client`.

Fluxo obrigatório:

```
Componente → Hook → Service → Supabase
```

Serviços previstos (a implementar em fases futuras):

- `products.service.ts`
- `categories.service.ts`
- `orders.service.ts`
- `settings.service.ts`     (configurações da loja, vindas do banco)
- `theme.service.ts`        (tema do storefront, vindo do banco)
- `integrations.service.ts` (credenciais MP / Melhor Envio por loja)
