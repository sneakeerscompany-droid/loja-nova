UPDATE public.integrations
SET config = jsonb_set(coalesce(config,'{}'::jsonb), '{webhook_secret}', to_jsonb(encode(gen_random_bytes(32),'hex'))),
    sandbox = true,
    updated_at = now()
WHERE provider='mercadopago';