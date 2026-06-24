# Supabase — instalação da loja

Este projeto foi desenhado para que uma loja nova seja instalada **sem nenhum passo manual no painel do Supabase**. Você precisa apenas:

1. Criar um projeto novo no Supabase
2. Rodar o `schema.sql`
3. Rodar `npm run setup:store`
4. Rodar `npm run audit:store`
5. Reivindicar o primeiro admin (`claim_first_admin`)

Pronto — a loja está operacional.

---

## Pré-requisitos

- Um projeto novo no [Supabase](https://supabase.com/dashboard)
- Node.js 18+ e `npm` instalados localmente
- As variáveis de ambiente abaixo exportadas no terminal:

```bash
export SUPABASE_URL="https://<seu-projeto>.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="<service_role_key do painel Supabase>"
```

> A `service_role_key` é encontrada em **Project Settings → API → service_role**. Ela é secreta; nunca compartilhe nem suba para o Git.

---

## Passo 1 — Aplicar o schema

Abra o **SQL Editor** do painel Supabase, cole o conteúdo de `supabase/schema.sql` e execute. Esse arquivo cria todas as tabelas, enums, funções, triggers, políticas RLS e *seeds* (feature flags, grupos de cliente, etc.).

Você pode rodar o `schema.sql` várias vezes sem medo — ele é idempotente.

---

## Passo 2 — Provisionar storage, settings e integrações

```bash
npm install
npm run setup:store
```

Esse comando:

- verifica a conexão com o Supabase
- confere se o schema foi aplicado
- cria os **10 buckets** de Storage com a visibilidade correta (7 públicos, 3 privados)
- garante os *singletons* de `store_settings`, `theme_settings`, `seo_settings`, `payment_settings` e `shipping_settings`
- garante as 4 integrações: `mercadopago`, `melhorenvio`, `meta_pixel`, `ga4`

É 100% idempotente: rode quantas vezes quiser.

---

## Passo 3 — Auditar a instalação

```bash
npm run audit:store
```

Esse comando faz uma checagem completa e imprime um relatório no final, por exemplo:

```
✅ Banco OK
✅ Buckets OK
✅ Seeds OK
✅ Integrações OK
```

Se aparecer qualquer `❌`, leia a mensagem e rode novamente `npm run setup:store` ou ajuste o que estiver faltando.

---

## Passo 4 — Reivindicar o primeiro admin

1. Cadastre-se normalmente na sua loja (tela de login/cadastro) com o e-mail que será o administrador.
2. Logado com esse usuário, abra o **SQL Editor** do Supabase e rode:

```sql
SELECT public.claim_first_admin();
```

A função só funciona se ainda não houver nenhum admin no sistema — depois disso ela retorna `false` e novos admins precisam ser criados por outro admin.

---

## Comandos disponíveis

| Comando | O que faz |
| --- | --- |
| `npm run setup:buckets` | Cria/ajusta apenas os 10 buckets de Storage |
| `npm run setup:store` | Provisiona buckets + settings + integrações |
| `npm run audit:store` | Audita banco, storage, seeds e integrações |

---

## Checklist final de replicação

- [ ] Rodei `supabase/schema.sql` no SQL Editor
- [ ] Rodei `npm run setup:store`
- [ ] Rodei `npm run audit:store` e vi todos os ✅
- [ ] Rodei `SELECT public.claim_first_admin();` logado com o admin

Se os quatro itens estiverem marcados, a loja está pronta para uso.
