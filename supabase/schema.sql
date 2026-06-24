-- =====================================================================
-- E-COMMERCE — SCHEMA ÚNICO E IDEMPOTENTE
-- ---------------------------------------------------------------------
-- Como usar:
--   1. Criar um novo projeto Supabase vazio.
--   2. Abrir o SQL Editor.
--   3. Colar este arquivo inteiro e executar.
--   4. Configurar variáveis de ambiente no deploy.
--   5. Acessar a aplicação e o PRIMEIRO usuário autenticado deve
--      chamar a função public.claim_first_admin() para receber o
--      papel de admin.
--
-- Este arquivo pode ser executado várias vezes sem quebrar.
-- =====================================================================

-- ---------------------------------------------------------------------
-- EXTENSÕES
-- ---------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------------------------------------------------------------------
-- ENUMS (idempotentes)
-- ---------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin','manager','editor','customer');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.order_status AS ENUM
    ('pending','paid','processing','shipped','delivered','canceled','refunded','payment_failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_method AS ENUM ('pix','card','boleto','manual');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.inventory_reason AS ENUM ('sale','restock','adjustment','return','cancel');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.variation_type AS ENUM ('color','size','voltage','material','custom');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.coupon_type AS ENUM ('percent','fixed','free_shipping');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.integration_provider AS ENUM ('mercadopago','melhorenvio','meta_pixel','ga4');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------------------------------------------------------------------
-- SEQUÊNCIAS
-- ---------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START 1000;

-- ---------------------------------------------------------------------
-- FUNÇÕES GENÉRICAS
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;

-- =====================================================================
-- USUÁRIOS / ROLES
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   TEXT,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role       public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Funções de papel (SECURITY DEFINER — evitam recursão em RLS)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role IN ('admin','manager','editor')
  )
$$;

-- Trigger: criar profile e vincular customer automaticamente
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  UPDATE public.customers
  SET user_id = NEW.id
  WHERE lower(email) = lower(NEW.email)
    AND user_id IS NULL;

  IF NOT FOUND THEN
    INSERT INTO public.customers (user_id, email, name)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', NEW.email)
    )
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Primeiro admin sem e-mail hardcoded
CREATE OR REPLACE FUNCTION public.claim_first_admin()
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid UUID := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    RETURN FALSE;
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (_uid, 'admin')
  ON CONFLICT DO NOTHING;
  RETURN TRUE;
END $$;
GRANT EXECUTE ON FUNCTION public.claim_first_admin() TO authenticated;

-- Policies
DROP POLICY IF EXISTS "profiles_self_select" ON public.profiles;
CREATE POLICY "profiles_self_select" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
CREATE POLICY "profiles_self_update" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());
DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
CREATE POLICY "profiles_admin_all" ON public.profiles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "user_roles_self_select" ON public.user_roles;
CREATE POLICY "user_roles_self_select" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
DROP POLICY IF EXISTS "user_roles_admin_manage" ON public.user_roles;
CREATE POLICY "user_roles_admin_manage" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =====================================================================
-- CONFIGURAÇÕES (singletons via id = 1)
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.store_settings (
  id              SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name      TEXT,
  whatsapp        TEXT,
  support_email   TEXT,
  logo_bucket     TEXT, logo_path TEXT,
  logo_height     INTEGER NOT NULL DEFAULT 44,
  favicon_bucket  TEXT, favicon_path TEXT,
  instagram_url   TEXT,
  facebook_url    TEXT,
  tiktok_url      TEXT,
  youtube_url     TEXT,
  address         TEXT,
  city            TEXT,
  state           TEXT,
  cep             TEXT,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.store_settings TO anon, authenticated;
GRANT ALL ON public.store_settings TO service_role;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.theme_settings (
  id                SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  background_color  TEXT NOT NULL DEFAULT '#ffffff',
  primary_color     TEXT NOT NULL DEFAULT '#111111',
  secondary_color   TEXT NOT NULL DEFAULT '#666666',
  accent_color      TEXT NOT NULL DEFAULT '#3b82f6',
  success_color     TEXT NOT NULL DEFAULT '#10b981',
  text_color        TEXT NOT NULL DEFAULT '#111111',
  font_family       TEXT NOT NULL DEFAULT 'Outfit'
    CHECK (font_family IN ('Outfit','Inter','Poppins','Montserrat','Roboto')),
  border_radius     TEXT NOT NULL DEFAULT 'md',
  container_width   TEXT NOT NULL DEFAULT 'xl',
  card_style        TEXT NOT NULL DEFAULT 'soft',
  button_style      TEXT NOT NULL DEFAULT 'solid',
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.theme_settings TO anon, authenticated;
GRANT ALL ON public.theme_settings TO service_role;
ALTER TABLE public.theme_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.seo_settings (
  id                SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  meta_title        TEXT,
  meta_description  TEXT,
  og_bucket         TEXT, og_path TEXT,
  canonical_url     TEXT,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.seo_settings TO anon, authenticated;
GRANT ALL ON public.seo_settings TO service_role;
ALTER TABLE public.seo_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.payment_settings (
  id                    SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  pix_enabled           BOOLEAN NOT NULL DEFAULT true,
  card_enabled          BOOLEAN NOT NULL DEFAULT true,
  boleto_enabled        BOOLEAN NOT NULL DEFAULT false,
  installments_enabled  BOOLEAN NOT NULL DEFAULT true,
  max_installments      SMALLINT NOT NULL DEFAULT 12,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payment_settings TO anon, authenticated;
GRANT ALL ON public.payment_settings TO service_role;
ALTER TABLE public.payment_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.shipping_settings (
  id                       SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  origin_cep               TEXT,
  free_shipping_min_value  NUMERIC(12,2),
  local_pickup_enabled     BOOLEAN NOT NULL DEFAULT false,
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.shipping_settings TO anon, authenticated;
GRANT ALL ON public.shipping_settings TO service_role;
ALTER TABLE public.shipping_settings ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------
-- home_settings — configurações editoriais da Home (singleton id=1)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.home_settings (
  id           SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  topbar       JSONB NOT NULL DEFAULT jsonb_build_object(
    'bg_color',           '#0a0a0a',
    'text_color',         '#ffffff',
    'search_bg_color',    '#ffffff',
    'search_text_color',  '#111111',
    'search_icon_color',  '#111111',
    'search_placeholder', 'O que você procura hoje?',
    'show_wishlist',      true,
    'show_login',         true,
    'show_cart',          true
  ),
  menu         JSONB NOT NULL DEFAULT jsonb_build_object(
    'bg_color',    '#ffffff',
    'text_color',  '#111111',
    'hover_color', '#e11d48',
    'mobile_mode', 'scroll'
  ),
  promo_bar    JSONB NOT NULL DEFAULT jsonb_build_object(
    'active',     true,
    'text',       'Ganhe 10% OFF na primeira compra com o cupom: PRIMEIRA10',
    'subtext',    'Válido para o primeiro pedido.',
    'bg_color',   '#0a0a0a',
    'text_color', '#ffffff',
    'link',       ''
  ),
  promo_strips JSONB NOT NULL DEFAULT jsonb_build_array(
    jsonb_build_object('active', true, 'text', 'A PARTIR DE R$ 19,99', 'link', '', 'bg_color', '#111111', 'text_color', '#ffffff', 'border_color', '#111111'),
    jsonb_build_object('active', true, 'text', 'A PARTIR DE R$ 49,99', 'link', '', 'bg_color', '#111111', 'text_color', '#ffffff', 'border_color', '#111111'),
    jsonb_build_object('active', true, 'text', 'A PARTIR DE R$ 69,99', 'link', '', 'bg_color', '#111111', 'text_color', '#ffffff', 'border_color', '#111111'),
    jsonb_build_object('active', true, 'text', 'A PARTIR DE R$ 99,99', 'link', '', 'bg_color', '#111111', 'text_color', '#ffffff', 'border_color', '#111111')
  ),
  daily_deals  JSONB NOT NULL DEFAULT jsonb_build_object(
    'active',           true,
    'title',            'Ofertas do dia',
    'side_text',        'Você não pode perder. Aproveite!',
    'bg_color',         '#dc2626',
    'text_color',       '#ffffff',
    'duration_minutes', 15
  ),
  product_card JSONB NOT NULL DEFAULT jsonb_build_object(
    'discount_bg_color',   '#10b981',
    'discount_text_color', '#ffffff',
    'star_color',          '#f59e0b',
    'price_color',         '#111111',
    'pix_color',           '#10b981',
    'show_stars',          true,
    'show_pix',            true,
    'show_installments',   true
  ),
  footer       JSONB NOT NULL DEFAULT jsonb_build_object(
    'bg_color',             '#0a0a0a',
    'text_color',           '#e5e5e5',
    'heading_color',        '#ffffff',
    'muted_color',          '#a3a3a3',
    'border_color',         '#262626',
    'show_socials',         true,
    'icon_style',           'mono',
    'show_payment_badges',  true,
    'show_security_badges', true
  ),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.home_settings TO anon, authenticated;
GRANT ALL ON public.home_settings TO service_role;
ALTER TABLE public.home_settings ENABLE ROW LEVEL SECURITY;


CREATE TABLE IF NOT EXISTS public.integrations (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider                 public.integration_provider NOT NULL UNIQUE,
  enabled                  BOOLEAN NOT NULL DEFAULT false,
  sandbox                  BOOLEAN NOT NULL DEFAULT true,
  config                   JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_connection_test     TIMESTAMPTZ,
  last_connection_status   TEXT,
  last_error               TEXT,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT ALL ON public.integrations TO service_role;
ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;

-- Policies de settings (leitura pública para os não-sensíveis)
DROP POLICY IF EXISTS "store_settings_read_all" ON public.store_settings;
CREATE POLICY "store_settings_read_all" ON public.store_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "store_settings_admin_write" ON public.store_settings;
CREATE POLICY "store_settings_admin_write" ON public.store_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "theme_settings_read_all" ON public.theme_settings;
CREATE POLICY "theme_settings_read_all" ON public.theme_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "theme_settings_admin_write" ON public.theme_settings;
CREATE POLICY "theme_settings_admin_write" ON public.theme_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "seo_settings_read_all" ON public.seo_settings;
CREATE POLICY "seo_settings_read_all" ON public.seo_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "seo_settings_admin_write" ON public.seo_settings;
CREATE POLICY "seo_settings_admin_write" ON public.seo_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "payment_settings_read_all" ON public.payment_settings;
CREATE POLICY "payment_settings_read_all" ON public.payment_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "payment_settings_admin_write" ON public.payment_settings;
CREATE POLICY "payment_settings_admin_write" ON public.payment_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "shipping_settings_read_all" ON public.shipping_settings;
CREATE POLICY "shipping_settings_read_all" ON public.shipping_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "shipping_settings_admin_write" ON public.shipping_settings;
CREATE POLICY "shipping_settings_admin_write" ON public.shipping_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "home_settings_read_all" ON public.home_settings;
CREATE POLICY "home_settings_read_all" ON public.home_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "home_settings_admin_write" ON public.home_settings;
CREATE POLICY "home_settings_admin_write" ON public.home_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "integrations_admin_all" ON public.integrations;
CREATE POLICY "integrations_admin_all" ON public.integrations FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Triggers updated_at
DROP TRIGGER IF EXISTS trg_store_settings_updated ON public.store_settings;
CREATE TRIGGER trg_store_settings_updated BEFORE UPDATE ON public.store_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_theme_settings_updated ON public.theme_settings;
CREATE TRIGGER trg_theme_settings_updated BEFORE UPDATE ON public.theme_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_seo_settings_updated ON public.seo_settings;
CREATE TRIGGER trg_seo_settings_updated BEFORE UPDATE ON public.seo_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_payment_settings_updated ON public.payment_settings;
CREATE TRIGGER trg_payment_settings_updated BEFORE UPDATE ON public.payment_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_shipping_settings_updated ON public.shipping_settings;
CREATE TRIGGER trg_shipping_settings_updated BEFORE UPDATE ON public.shipping_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_home_settings_updated ON public.home_settings;
CREATE TRIGGER trg_home_settings_updated BEFORE UPDATE ON public.home_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_integrations_updated ON public.integrations;
CREATE TRIGGER trg_integrations_updated BEFORE UPDATE ON public.integrations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Seeds singletons
INSERT INTO public.store_settings (id) VALUES (1) ON CONFLICT DO NOTHING;
INSERT INTO public.theme_settings (id) VALUES (1) ON CONFLICT DO NOTHING;
INSERT INTO public.seo_settings (id) VALUES (1) ON CONFLICT DO NOTHING;
INSERT INTO public.payment_settings (id) VALUES (1) ON CONFLICT DO NOTHING;
INSERT INTO public.shipping_settings (id) VALUES (1) ON CONFLICT DO NOTHING;
INSERT INTO public.home_settings (id) VALUES (1) ON CONFLICT DO NOTHING;


INSERT INTO public.integrations (provider) VALUES
  ('mercadopago'),('melhorenvio'),('meta_pixel'),('ga4')
ON CONFLICT (provider) DO NOTHING;

-- =====================================================================
-- CATÁLOGO
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.categories (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT NOT NULL UNIQUE,
  description   TEXT,
  parent_id     UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  active        BOOLEAN NOT NULL DEFAULT true,
  sort_order    INT NOT NULL DEFAULT 0,
  image_bucket  TEXT, image_path TEXT, image_filename TEXT,
  image_mime_type TEXT, image_size BIGINT, image_alt TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.brands (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT NOT NULL UNIQUE,
  description   TEXT,
  active        BOOLEAN NOT NULL DEFAULT true,
  logo_bucket   TEXT, logo_path TEXT, logo_filename TEXT,
  logo_mime_type TEXT, logo_size BIGINT, logo_alt TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.brands TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.brands TO authenticated;
GRANT ALL ON public.brands TO service_role;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.products (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name               TEXT NOT NULL,
  slug               TEXT NOT NULL UNIQUE,
  description        TEXT,
  short_description  TEXT,
  price              NUMERIC(12,2) NOT NULL DEFAULT 0,
  sale_price         NUMERIC(12,2),
  compare_price      NUMERIC(12,2),
  stock              INT NOT NULL DEFAULT 0,
  min_stock          INT NOT NULL DEFAULT 0,
  sku                TEXT,
  weight             NUMERIC(10,3),
  height             NUMERIC(10,2),
  width              NUMERIC(10,2),
  length             NUMERIC(10,2),
  category_id        UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  brand_id           UUID REFERENCES public.brands(id) ON DELETE SET NULL,
  active             BOOLEAN NOT NULL DEFAULT true,
  featured           BOOLEAN NOT NULL DEFAULT false,
  new_product        BOOLEAN NOT NULL DEFAULT false,
  seo_title          TEXT,
  seo_description    TEXT,
  metadata           JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand ON public.products(brand_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products(active);

CREATE TABLE IF NOT EXISTS public.product_images (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  bucket      TEXT NOT NULL,
  path        TEXT NOT NULL,
  filename    TEXT,
  mime_type   TEXT,
  size        BIGINT,
  alt_text    TEXT,
  sort_order  INT NOT NULL DEFAULT 0,
  is_main     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.product_images TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_images TO authenticated;
GRANT ALL ON public.product_images TO service_role;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.product_videos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  bucket      TEXT NOT NULL,
  path        TEXT NOT NULL,
  filename    TEXT,
  mime_type   TEXT,
  size        BIGINT,
  alt_text    TEXT,
  sort_order  INT NOT NULL DEFAULT 0,
  is_main     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.product_videos TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_videos TO authenticated;
GRANT ALL ON public.product_videos TO service_role;
ALTER TABLE public.product_videos ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.product_variations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  type        public.variation_type NOT NULL DEFAULT 'custom',
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.product_variations TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_variations TO authenticated;
GRANT ALL ON public.product_variations TO service_role;
ALTER TABLE public.product_variations ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.product_variation_options (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variation_id  UUID NOT NULL REFERENCES public.product_variations(id) ON DELETE CASCADE,
  label         TEXT NOT NULL,
  value         TEXT,
  color_hex     TEXT,
  sku           TEXT,
  price_delta   NUMERIC(12,2) NOT NULL DEFAULT 0,
  stock         INT NOT NULL DEFAULT 0,
  active        BOOLEAN NOT NULL DEFAULT true,
  sort_order    INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.product_variation_options TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_variation_options TO authenticated;
GRANT ALL ON public.product_variation_options TO service_role;
ALTER TABLE public.product_variation_options ENABLE ROW LEVEL SECURITY;

-- Combinações vendáveis de variações (ex.: "Preto / P")
CREATE TABLE IF NOT EXISTS public.product_variants (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku           TEXT,
  barcode       TEXT,
  price         NUMERIC(12,2),
  price_delta   NUMERIC(12,2) NOT NULL DEFAULT 0,
  stock         INT NOT NULL DEFAULT 0,
  min_stock     INT NOT NULL DEFAULT 0,
  active        BOOLEAN NOT NULL DEFAULT true,
  weight_grams  INT,
  length_cm     NUMERIC(10,2),
  width_cm      NUMERIC(10,2),
  height_cm     NUMERIC(10,2),
  sort_order    INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.product_variants TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_variants TO authenticated;
GRANT ALL ON public.product_variants TO service_role;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_product_variants_product ON public.product_variants(product_id);

DROP POLICY IF EXISTS "product_variants_public_read" ON public.product_variants;
CREATE POLICY "product_variants_public_read" ON public.product_variants FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_variants.product_id AND p.active = true));
DROP POLICY IF EXISTS "product_variants_staff_all" ON public.product_variants;
CREATE POLICY "product_variants_staff_all" ON public.product_variants FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
DROP TRIGGER IF EXISTS trg_product_variants_updated_at ON public.product_variants;
CREATE TRIGGER trg_product_variants_updated_at BEFORE UPDATE ON public.product_variants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.product_variant_options (
  variant_id  UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  option_id   UUID NOT NULL REFERENCES public.product_variation_options(id) ON DELETE CASCADE,
  PRIMARY KEY (variant_id, option_id)
);
GRANT SELECT ON public.product_variant_options TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_variant_options TO authenticated;
GRANT ALL ON public.product_variant_options TO service_role;
ALTER TABLE public.product_variant_options ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pvo_link_public_read" ON public.product_variant_options;
CREATE POLICY "pvo_link_public_read" ON public.product_variant_options FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.product_variants v JOIN public.products p ON p.id = v.product_id
    WHERE v.id = product_variant_options.variant_id AND p.active = true
  ));
DROP POLICY IF EXISTS "pvo_link_staff_all" ON public.product_variant_options;
CREATE POLICY "pvo_link_staff_all" ON public.product_variant_options FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));


CREATE TABLE IF NOT EXISTS public.product_attributes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  value       TEXT NOT NULL,
  sort_order  INT NOT NULL DEFAULT 0
);
GRANT SELECT ON public.product_attributes TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_attributes TO authenticated;
GRANT ALL ON public.product_attributes TO service_role;
ALTER TABLE public.product_attributes ENABLE ROW LEVEL SECURITY;

-- Policies catálogo
DROP POLICY IF EXISTS "categories_public_read" ON public.categories;
CREATE POLICY "categories_public_read" ON public.categories FOR SELECT TO anon, authenticated USING (active = true);
DROP POLICY IF EXISTS "categories_staff_all" ON public.categories;
CREATE POLICY "categories_staff_all" ON public.categories FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "brands_public_read" ON public.brands;
CREATE POLICY "brands_public_read" ON public.brands FOR SELECT TO anon, authenticated USING (active = true);
DROP POLICY IF EXISTS "brands_staff_all" ON public.brands;
CREATE POLICY "brands_staff_all" ON public.brands FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products FOR SELECT TO anon, authenticated USING (active = true);
DROP POLICY IF EXISTS "products_staff_all" ON public.products;
CREATE POLICY "products_staff_all" ON public.products FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "product_images_public_read" ON public.product_images;
CREATE POLICY "product_images_public_read" ON public.product_images FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.active = true));
DROP POLICY IF EXISTS "product_images_staff_all" ON public.product_images;
CREATE POLICY "product_images_staff_all" ON public.product_images FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "product_videos_public_read" ON public.product_videos;
CREATE POLICY "product_videos_public_read" ON public.product_videos FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.active = true));
DROP POLICY IF EXISTS "product_videos_staff_all" ON public.product_videos;
CREATE POLICY "product_videos_staff_all" ON public.product_videos FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "product_variations_public_read" ON public.product_variations;
CREATE POLICY "product_variations_public_read" ON public.product_variations FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.active = true));
DROP POLICY IF EXISTS "product_variations_staff_all" ON public.product_variations;
CREATE POLICY "product_variations_staff_all" ON public.product_variations FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "pvo_public_read" ON public.product_variation_options;
CREATE POLICY "pvo_public_read" ON public.product_variation_options FOR SELECT TO anon, authenticated
  USING (active = true AND EXISTS (
    SELECT 1 FROM public.product_variations v JOIN public.products p ON p.id = v.product_id
    WHERE v.id = variation_id AND p.active = true));
DROP POLICY IF EXISTS "pvo_staff_all" ON public.product_variation_options;
CREATE POLICY "pvo_staff_all" ON public.product_variation_options FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "product_attributes_public_read" ON public.product_attributes;
CREATE POLICY "product_attributes_public_read" ON public.product_attributes FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.active = true));
DROP POLICY IF EXISTS "product_attributes_staff_all" ON public.product_attributes;
CREATE POLICY "product_attributes_staff_all" ON public.product_attributes FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- Triggers updated_at catálogo
DROP TRIGGER IF EXISTS trg_categories_updated ON public.categories;
CREATE TRIGGER trg_categories_updated BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_brands_updated ON public.brands;
CREATE TRIGGER trg_brands_updated BEFORE UPDATE ON public.brands FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_products_updated ON public.products;
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =====================================================================
-- ESTOQUE
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id            UUID REFERENCES public.products(id) ON DELETE CASCADE,
  variation_option_id   UUID REFERENCES public.product_variation_options(id) ON DELETE CASCADE,
  variant_id            UUID REFERENCES public.product_variants(id) ON DELETE CASCADE,
  qty_delta             INT NOT NULL,
  reason                public.inventory_reason NOT NULL,
  note                  TEXT,
  created_by            UUID,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (product_id IS NOT NULL OR variation_option_id IS NOT NULL OR variant_id IS NOT NULL)
);

GRANT SELECT, INSERT ON public.inventory_movements TO authenticated;
GRANT ALL ON public.inventory_movements TO service_role;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.stock_alerts (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id            UUID REFERENCES public.products(id) ON DELETE CASCADE,
  variation_option_id   UUID REFERENCES public.product_variation_options(id) ON DELETE CASCADE,
  current_stock         INT NOT NULL,
  min_stock             INT NOT NULL,
  resolved              BOOLEAN NOT NULL DEFAULT false,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at           TIMESTAMPTZ
);
GRANT SELECT, UPDATE ON public.stock_alerts TO authenticated;
GRANT ALL ON public.stock_alerts TO service_role;
ALTER TABLE public.stock_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "inventory_movements_staff_all" ON public.inventory_movements;
CREATE POLICY "inventory_movements_staff_all" ON public.inventory_movements FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "stock_alerts_staff_all" ON public.stock_alerts;
CREATE POLICY "stock_alerts_staff_all" ON public.stock_alerts FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- Aplica movimento de estoque + alerta
CREATE OR REPLACE FUNCTION public.apply_inventory_movement()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  _stock INT;
  _min   INT;
  _pid   UUID;
BEGIN
  IF NEW.variant_id IS NOT NULL THEN
    UPDATE public.product_variants
      SET stock = stock + NEW.qty_delta
      WHERE id = NEW.variant_id
      RETURNING stock, min_stock, product_id INTO _stock, _min, _pid;
  ELSIF NEW.variation_option_id IS NOT NULL THEN
    UPDATE public.product_variation_options
      SET stock = stock + NEW.qty_delta
      WHERE id = NEW.variation_option_id
      RETURNING stock INTO _stock;
    SELECT v.product_id INTO _pid
      FROM public.product_variations v
      JOIN public.product_variation_options o ON o.variation_id = v.id
      WHERE o.id = NEW.variation_option_id;
    SELECT min_stock INTO _min FROM public.products WHERE id = _pid;
  ELSE
    UPDATE public.products
      SET stock = stock + NEW.qty_delta
      WHERE id = NEW.product_id
      RETURNING stock, min_stock INTO _stock, _min;
  END IF;

  IF _stock IS NOT NULL AND _min IS NOT NULL AND _stock <= _min THEN
    INSERT INTO public.stock_alerts (product_id, variation_option_id, current_stock, min_stock)
    VALUES (COALESCE(_pid, NEW.product_id), NEW.variation_option_id, _stock, _min);
  END IF;
  RETURN NEW;
END $$;


DROP TRIGGER IF EXISTS trg_apply_inventory ON public.inventory_movements;
CREATE TRIGGER trg_apply_inventory AFTER INSERT ON public.inventory_movements
  FOR EACH ROW EXECUTE FUNCTION public.apply_inventory_movement();

-- =====================================================================
-- CLIENTES
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.customers (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  name           TEXT,
  email          TEXT,
  phone          TEXT,
  document       TEXT,
  total_spent    NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_orders   INT NOT NULL DEFAULT 0,
  last_order_at  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id   UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  name          TEXT,
  phone         TEXT,
  cep           TEXT,
  street        TEXT,
  number        TEXT,
  complement    TEXT,
  neighborhood  TEXT,
  city          TEXT,
  state         TEXT,
  is_default    BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_addresses TO authenticated;
GRANT ALL ON public.customer_addresses TO service_role;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "customers_self_select" ON public.customers;
CREATE POLICY "customers_self_select" ON public.customers FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "customers_self_update" ON public.customers;
CREATE POLICY "customers_self_update" ON public.customers FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "customers_staff_all" ON public.customers;
CREATE POLICY "customers_staff_all" ON public.customers FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "customer_addresses_self" ON public.customer_addresses;
CREATE POLICY "customer_addresses_self" ON public.customer_addresses FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = customer_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = customer_id AND c.user_id = auth.uid()));
DROP POLICY IF EXISTS "customer_addresses_staff" ON public.customer_addresses;
CREATE POLICY "customer_addresses_staff" ON public.customer_addresses FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP TRIGGER IF EXISTS trg_customers_updated ON public.customers;
CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_customer_addresses_updated ON public.customer_addresses;
CREATE TRIGGER trg_customer_addresses_updated BEFORE UPDATE ON public.customer_addresses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =====================================================================
-- CRM: groups, group members, tags, notes
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.customer_groups (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  description TEXT,
  color       TEXT,
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_groups TO authenticated;
GRANT ALL ON public.customer_groups TO service_role;
ALTER TABLE public.customer_groups ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "customer_groups_staff" ON public.customer_groups;
CREATE POLICY "customer_groups_staff" ON public.customer_groups FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE TABLE IF NOT EXISTS public.customer_group_members (
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  group_id    UUID NOT NULL REFERENCES public.customer_groups(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  assigned_by UUID,
  PRIMARY KEY (customer_id, group_id)
);
CREATE INDEX IF NOT EXISTS idx_cgm_group ON public.customer_group_members(group_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_group_members TO authenticated;
GRANT ALL ON public.customer_group_members TO service_role;
ALTER TABLE public.customer_group_members ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "customer_group_members_staff" ON public.customer_group_members;
CREATE POLICY "customer_group_members_staff" ON public.customer_group_members FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE TABLE IF NOT EXISTS public.customer_tags (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  tag         TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (customer_id, tag)
);
CREATE INDEX IF NOT EXISTS idx_customer_tags_customer ON public.customer_tags(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_tags_tag ON public.customer_tags(tag);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_tags TO authenticated;
GRANT ALL ON public.customer_tags TO service_role;
ALTER TABLE public.customer_tags ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "customer_tags_staff" ON public.customer_tags;
CREATE POLICY "customer_tags_staff" ON public.customer_tags FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE TABLE IF NOT EXISTS public.customer_notes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  body        TEXT NOT NULL,
  created_by  UUID,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_customer_notes_customer ON public.customer_notes(customer_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_notes TO authenticated;
GRANT ALL ON public.customer_notes TO service_role;
ALTER TABLE public.customer_notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "customer_notes_staff" ON public.customer_notes;
CREATE POLICY "customer_notes_staff" ON public.customer_notes FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP TRIGGER IF EXISTS trg_customer_groups_updated ON public.customer_groups;
CREATE TRIGGER trg_customer_groups_updated BEFORE UPDATE ON public.customer_groups
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_customer_notes_updated ON public.customer_notes;
CREATE TRIGGER trg_customer_notes_updated BEFORE UPDATE ON public.customer_notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Seed default CRM groups (idempotente)
INSERT INTO public.customer_groups (slug, name, description, color, sort_order) VALUES
  ('vip',       'VIP',                'Clientes de alto valor',     '#a855f7', 1),
  ('recurring', 'Cliente recorrente', 'Clientes com 2+ pedidos',    '#0ea5e9', 2),
  ('new',       'Novo cliente',       'Primeiro pedido recente',    '#22c55e', 3),
  ('inactive',  'Inativo',            'Sem pedidos há muito tempo', '#64748b', 4)
ON CONFLICT (slug) DO NOTHING;


-- =====================================================================
-- PEDIDOS
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.orders (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number            TEXT UNIQUE,
  customer_id       UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name     TEXT,
  customer_email    TEXT,
  customer_phone    TEXT,
  status            public.order_status NOT NULL DEFAULT 'pending',
  subtotal          NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_total    NUMERIC(12,2) NOT NULL DEFAULT 0,
  shipping_total    NUMERIC(12,2) NOT NULL DEFAULT 0,
  total             NUMERIC(12,2) NOT NULL DEFAULT 0,
  coupon_code       TEXT,
  payment_method    public.payment_method,
  shipping_method   TEXT,
  shipping_address  JSONB,
  billing_address   JSONB,
  notes             TEXT,
  metadata          JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);

CREATE TABLE IF NOT EXISTS public.order_items (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id             UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id           UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variation_option_id  UUID REFERENCES public.product_variation_options(id) ON DELETE SET NULL,
  variant_id           UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  name_snapshot        TEXT NOT NULL,
  sku_snapshot         TEXT,
  image_snapshot       TEXT,
  quantity             INT NOT NULL DEFAULT 1,
  unit_price           NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_price          NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id     UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  old_status   public.order_status,
  new_status   public.order_status NOT NULL,
  note         TEXT,
  changed_by   UUID,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.order_status_history TO authenticated;
GRANT ALL ON public.order_status_history TO service_role;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "orders_owner_select" ON public.orders;
CREATE POLICY "orders_owner_select" ON public.orders FOR SELECT TO authenticated
  USING (
    public.is_staff(auth.uid())
    OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id = customer_id AND c.user_id = auth.uid())
  );
DROP POLICY IF EXISTS "orders_staff_all" ON public.orders;
CREATE POLICY "orders_staff_all" ON public.orders FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "order_items_owner_select" ON public.order_items;
CREATE POLICY "order_items_owner_select" ON public.order_items FOR SELECT TO authenticated
  USING (
    public.is_staff(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.customers c ON c.id = o.customer_id
      WHERE o.id = order_id AND c.user_id = auth.uid())
  );
DROP POLICY IF EXISTS "order_items_staff_all" ON public.order_items;
CREATE POLICY "order_items_staff_all" ON public.order_items FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "order_status_history_owner_select" ON public.order_status_history;
CREATE POLICY "order_status_history_owner_select" ON public.order_status_history FOR SELECT TO authenticated
  USING (
    public.is_staff(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.customers c ON c.id = o.customer_id
      WHERE o.id = order_id AND c.user_id = auth.uid())
  );
DROP POLICY IF EXISTS "order_status_history_staff_all" ON public.order_status_history;
CREATE POLICY "order_status_history_staff_all" ON public.order_status_history FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- Gerar número do pedido
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.number IS NULL OR NEW.number = '' THEN
    NEW.number := '#' || to_char(now(),'YYYYMMDD') || '-' ||
                  lpad(nextval('public.order_number_seq')::text, 4, '0');
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_orders_number ON public.orders;
CREATE TRIGGER trg_orders_number BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.generate_order_number();

-- Histórico de status
CREATE OR REPLACE FUNCTION public.log_order_status_change()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.order_status_history (order_id, old_status, new_status, changed_by)
    VALUES (NEW.id, OLD.status, NEW.status, auth.uid());
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_orders_status_log ON public.orders;
CREATE TRIGGER trg_orders_status_log AFTER UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.log_order_status_change();

DROP TRIGGER IF EXISTS trg_orders_updated ON public.orders;
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Recalcular agregados do cliente (total_orders, total_spent, last_order_at) ao mudar pedidos
CREATE OR REPLACE FUNCTION public.recompute_customer_aggregates(_customer_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _customer_id IS NULL THEN RETURN; END IF;
  UPDATE public.customers c
  SET total_orders = COALESCE(agg.cnt, 0),
      total_spent  = COALESCE(agg.spent, 0),
      last_order_at = agg.last_at
  FROM (
    SELECT
      COUNT(*) FILTER (WHERE status IN ('paid','processing','shipped','delivered')) AS cnt,
      COALESCE(SUM(total) FILTER (WHERE status IN ('paid','processing','shipped','delivered')), 0) AS spent,
      MAX(created_at) FILTER (WHERE status IN ('paid','processing','shipped','delivered')) AS last_at
    FROM public.orders WHERE customer_id = _customer_id
  ) agg
  WHERE c.id = _customer_id;
END; $$;

CREATE OR REPLACE FUNCTION public.tg_orders_recompute_customer()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recompute_customer_aggregates(OLD.customer_id);
    RETURN OLD;
  END IF;
  PERFORM public.recompute_customer_aggregates(NEW.customer_id);
  IF TG_OP = 'UPDATE' AND OLD.customer_id IS DISTINCT FROM NEW.customer_id THEN
    PERFORM public.recompute_customer_aggregates(OLD.customer_id);
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS orders_recompute_customer_aggregates ON public.orders;
CREATE TRIGGER orders_recompute_customer_aggregates
AFTER INSERT OR UPDATE OF status, total, customer_id OR DELETE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.tg_orders_recompute_customer();


-- =====================================================================
-- PAGAMENTOS
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.payments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  provider        TEXT NOT NULL,
  method          public.payment_method,
  status          TEXT NOT NULL DEFAULT 'pending',
  amount          NUMERIC(12,2) NOT NULL DEFAULT 0,
  external_id     TEXT,
  checkout_url    TEXT,
  qr_code         TEXT,
  qr_code_base64  TEXT,
  raw             JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id   UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  provider     TEXT NOT NULL,
  event_type   TEXT,
  external_id  TEXT,
  status       TEXT,
  raw          JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payment_transactions TO authenticated;
GRANT ALL ON public.payment_transactions TO service_role;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payments_owner_select" ON public.payments;
CREATE POLICY "payments_owner_select" ON public.payments FOR SELECT TO authenticated
  USING (
    public.is_staff(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.customers c ON c.id = o.customer_id
      WHERE o.id = order_id AND c.user_id = auth.uid())
  );
DROP POLICY IF EXISTS "payments_staff_all" ON public.payments;
CREATE POLICY "payments_staff_all" ON public.payments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "payment_transactions_admin_all" ON public.payment_transactions;
CREATE POLICY "payment_transactions_admin_all" ON public.payment_transactions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP TRIGGER IF EXISTS trg_payments_updated ON public.payments;
CREATE TRIGGER trg_payments_updated BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =====================================================================
-- FRETE
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.shipments (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id       UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  provider       TEXT NOT NULL,
  service_name   TEXT,
  price          NUMERIC(12,2),
  delivery_time  INT,
  external_id    TEXT,
  tracking_code  TEXT,
  label_bucket   TEXT,
  label_path     TEXT,
  label_url      TEXT,
  status         TEXT NOT NULL DEFAULT 'pending',
  raw            JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.shipments TO authenticated;
GRANT ALL ON public.shipments TO service_role;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shipments_owner_select" ON public.shipments;
CREATE POLICY "shipments_owner_select" ON public.shipments FOR SELECT TO authenticated
  USING (
    public.is_staff(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.customers c ON c.id = o.customer_id
      WHERE o.id = order_id AND c.user_id = auth.uid())
  );
DROP POLICY IF EXISTS "shipments_staff_all" ON public.shipments;
CREATE POLICY "shipments_staff_all" ON public.shipments FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP TRIGGER IF EXISTS trg_shipments_updated ON public.shipments;
CREATE TRIGGER trg_shipments_updated BEFORE UPDATE ON public.shipments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =====================================================================
-- MARKETING / CONTEÚDO
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.banners (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title               TEXT,
  subtitle            TEXT,
  button_text         TEXT,
  button_link         TEXT,
  placement           TEXT,
  active              BOOLEAN NOT NULL DEFAULT true,
  sort_order          INT NOT NULL DEFAULT 0,
  starts_at           TIMESTAMPTZ,
  ends_at             TIMESTAMPTZ,
  desktop_bucket      TEXT, desktop_path TEXT, desktop_filename TEXT,
  desktop_mime_type   TEXT, desktop_size BIGINT, desktop_alt TEXT,
  mobile_bucket       TEXT, mobile_path TEXT, mobile_filename TEXT,
  mobile_mime_type    TEXT, mobile_size BIGINT, mobile_alt TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.banners TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.banners TO authenticated;
GRANT ALL ON public.banners TO service_role;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.pages (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title            TEXT NOT NULL,
  slug             TEXT NOT NULL UNIQUE,
  content          TEXT,
  published        BOOLEAN NOT NULL DEFAULT false,
  seo_title        TEXT,
  seo_description  TEXT,
  og_bucket        TEXT, og_path TEXT, og_filename TEXT,
  og_mime_type     TEXT, og_size BIGINT, og_alt TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.pages TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.pages TO authenticated;
GRANT ALL ON public.pages TO service_role;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.coupons (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code              TEXT NOT NULL UNIQUE,
  type              public.coupon_type NOT NULL,
  value             NUMERIC(12,2) NOT NULL DEFAULT 0,
  min_order_value   NUMERIC(12,2),
  max_uses          INT,
  uses_count        INT NOT NULL DEFAULT 0,
  starts_at         TIMESTAMPTZ,
  ends_at           TIMESTAMPTZ,
  active            BOOLEAN NOT NULL DEFAULT true,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT ALL ON public.coupons TO service_role;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.testimonials (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  message       TEXT NOT NULL,
  rating        SMALLINT CHECK (rating BETWEEN 1 AND 5),
  approved      BOOLEAN NOT NULL DEFAULT false,
  image_bucket  TEXT,
  image_path    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.testimonials TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.testimonials TO authenticated;
GRANT ALL ON public.testimonials TO service_role;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "banners_public_read" ON public.banners;
CREATE POLICY "banners_public_read" ON public.banners FOR SELECT TO anon, authenticated
  USING (active = true
    AND (starts_at IS NULL OR starts_at <= now())
    AND (ends_at IS NULL OR ends_at >= now()));
DROP POLICY IF EXISTS "banners_staff_all" ON public.banners;
CREATE POLICY "banners_staff_all" ON public.banners FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "pages_public_read" ON public.pages;
CREATE POLICY "pages_public_read" ON public.pages FOR SELECT TO anon, authenticated USING (published = true);
DROP POLICY IF EXISTS "pages_staff_all" ON public.pages;
CREATE POLICY "pages_staff_all" ON public.pages FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "coupons_staff_all" ON public.coupons;
CREATE POLICY "coupons_staff_all" ON public.coupons FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "testimonials_public_read" ON public.testimonials;
CREATE POLICY "testimonials_public_read" ON public.testimonials FOR SELECT TO anon, authenticated USING (approved = true);
DROP POLICY IF EXISTS "testimonials_staff_all" ON public.testimonials;
CREATE POLICY "testimonials_staff_all" ON public.testimonials FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP TRIGGER IF EXISTS trg_banners_updated ON public.banners;
CREATE TRIGGER trg_banners_updated BEFORE UPDATE ON public.banners FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_pages_updated ON public.pages;
CREATE TRIGGER trg_pages_updated BEFORE UPDATE ON public.pages FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_coupons_updated ON public.coupons;
CREATE TRIGGER trg_coupons_updated BEFORE UPDATE ON public.coupons FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_testimonials_updated ON public.testimonials;
CREATE TRIGGER trg_testimonials_updated BEFORE UPDATE ON public.testimonials FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Validação pública de cupom (sem expor a tabela)
CREATE OR REPLACE FUNCTION public.validate_coupon(_code TEXT, _order_value NUMERIC DEFAULT 0)
RETURNS TABLE (code TEXT, type public.coupon_type, value NUMERIC, valid BOOLEAN, reason TEXT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE c RECORD;
BEGIN
  SELECT * INTO c FROM public.coupons WHERE code = _code;
  IF NOT FOUND THEN RETURN QUERY SELECT _code, NULL::public.coupon_type, 0::NUMERIC, FALSE, 'Cupom inexistente'; RETURN; END IF;
  IF NOT c.active THEN RETURN QUERY SELECT c.code, c.type, c.value, FALSE, 'Cupom inativo'; RETURN; END IF;
  IF c.starts_at IS NOT NULL AND c.starts_at > now() THEN RETURN QUERY SELECT c.code, c.type, c.value, FALSE, 'Cupom ainda não vigente'; RETURN; END IF;
  IF c.ends_at IS NOT NULL AND c.ends_at < now() THEN RETURN QUERY SELECT c.code, c.type, c.value, FALSE, 'Cupom expirado'; RETURN; END IF;
  IF c.max_uses IS NOT NULL AND c.uses_count >= c.max_uses THEN RETURN QUERY SELECT c.code, c.type, c.value, FALSE, 'Cupom esgotado'; RETURN; END IF;
  IF c.min_order_value IS NOT NULL AND _order_value < c.min_order_value THEN RETURN QUERY SELECT c.code, c.type, c.value, FALSE, 'Valor mínimo não atingido'; RETURN; END IF;
  RETURN QUERY SELECT c.code, c.type, c.value, TRUE, NULL::TEXT;
END $$;
GRANT EXECUTE ON FUNCTION public.validate_coupon(TEXT, NUMERIC) TO anon, authenticated;

-- =====================================================================
-- SISTEMA
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.feature_flags (
  key          TEXT PRIMARY KEY,
  enabled      BOOLEAN NOT NULL DEFAULT false,
  description  TEXT,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.feature_flags TO anon, authenticated;
GRANT ALL ON public.feature_flags TO service_role;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.webhook_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider     TEXT NOT NULL,
  event_type   TEXT,
  status       TEXT,
  payload      JSONB,
  error        TEXT,
  received_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT ALL ON public.webhook_logs TO service_role;
ALTER TABLE public.webhook_logs ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.system_errors (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source       TEXT,
  message      TEXT,
  stack        TEXT,
  context      JSONB,
  occurred_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT ALL ON public.system_errors TO service_role;
ALTER TABLE public.system_errors ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name   TEXT NOT NULL,
  record_id    TEXT,
  action       TEXT NOT NULL,
  before       JSONB,
  after        JSONB,
  user_id      UUID,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "feature_flags_public_read" ON public.feature_flags;
CREATE POLICY "feature_flags_public_read" ON public.feature_flags FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "feature_flags_admin_write" ON public.feature_flags;
CREATE POLICY "feature_flags_admin_write" ON public.feature_flags FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "webhook_logs_admin_all" ON public.webhook_logs;
CREATE POLICY "webhook_logs_admin_all" ON public.webhook_logs FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "system_errors_admin_all" ON public.system_errors;
CREATE POLICY "system_errors_admin_all" ON public.system_errors FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "audit_logs_admin_all" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_all" ON public.audit_logs FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Audit log genérico
CREATE OR REPLACE FUNCTION public.audit_row()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  row_data jsonb;
BEGIN
  row_data := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;

  INSERT INTO public.audit_logs (table_name, record_id, action, before, after, user_id)
  VALUES (
    TG_TABLE_NAME,
    row_data->>'id',
    TG_OP,
    CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END,
    CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END,
    auth.uid()
  );

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $$;

DROP TRIGGER IF EXISTS trg_audit_integrations ON public.integrations;
CREATE TRIGGER trg_audit_integrations AFTER INSERT OR UPDATE OR DELETE ON public.integrations
  FOR EACH ROW EXECUTE FUNCTION public.audit_row();
DROP TRIGGER IF EXISTS trg_audit_payment_settings ON public.payment_settings;
CREATE TRIGGER trg_audit_payment_settings AFTER INSERT OR UPDATE OR DELETE ON public.payment_settings
  FOR EACH ROW EXECUTE FUNCTION public.audit_row();
DROP TRIGGER IF EXISTS trg_audit_shipping_settings ON public.shipping_settings;
CREATE TRIGGER trg_audit_shipping_settings AFTER INSERT OR UPDATE OR DELETE ON public.shipping_settings
  FOR EACH ROW EXECUTE FUNCTION public.audit_row();
DROP TRIGGER IF EXISTS trg_audit_user_roles ON public.user_roles;
CREATE TRIGGER trg_audit_user_roles AFTER INSERT OR UPDATE OR DELETE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.audit_row();
DROP TRIGGER IF EXISTS trg_audit_products ON public.products;
CREATE TRIGGER trg_audit_products AFTER INSERT OR UPDATE OR DELETE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.audit_row();
DROP TRIGGER IF EXISTS trg_audit_orders ON public.orders;
CREATE TRIGGER trg_audit_orders AFTER INSERT OR UPDATE OR DELETE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.audit_row();

-- Seeds de feature flags
INSERT INTO public.feature_flags (key, enabled, description) VALUES
  ('enable_blog', false, 'Habilita seção de blog'),
  ('enable_reviews', false, 'Habilita avaliações de produtos'),
  ('enable_coupons', true,  'Habilita cupons de desconto'),
  ('enable_whatsapp_checkout', false, 'Habilita checkout via WhatsApp'),
  ('enable_importer', false, 'Habilita importador de produtos'),
  ('enable_abandoned_cart', false, 'Habilita carrinho abandonado')
ON CONFLICT (key) DO NOTHING;

-- Seeds de páginas padrão
INSERT INTO public.pages (title, slug, published) VALUES
  ('Quem Somos', 'quem-somos', false),
  ('Política de Privacidade', 'politica-de-privacidade', false),
  ('Trocas e Devoluções', 'trocas-e-devolucoes', false),
  ('Entregas', 'entregas', false),
  ('Termos de Uso', 'termos-de-uso', false)
ON CONFLICT (slug) DO NOTHING;

-- =====================================================================
-- STORAGE BUCKETS
-- =====================================================================

INSERT INTO storage.buckets (id, name, public) VALUES
  ('product-images',  'product-images',  true),
  ('category-images', 'category-images', true),
  ('brand-logos',     'brand-logos',     true),
  ('banners',         'banners',         true),
  ('blog-media',      'blog-media',      true),
  ('store-assets',    'store-assets',    true),
  ('user-avatars',    'user-avatars',    true),
  ('shipping-labels', 'shipping-labels', false),
  ('invoices',        'invoices',        false),
  ('imports',         'imports',         false)
ON CONFLICT (id) DO NOTHING;

-- Policies de storage.objects
-- Leitura pública dos buckets públicos
DROP POLICY IF EXISTS "public_buckets_read" ON storage.objects;
CREATE POLICY "public_buckets_read" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id IN ('product-images','category-images','brand-logos','banners','blog-media','store-assets','user-avatars'));

-- Escrita por staff nos buckets gerenciados pelo admin
DROP POLICY IF EXISTS "staff_buckets_write" ON storage.objects;
CREATE POLICY "staff_buckets_write" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('product-images','category-images','brand-logos','banners','blog-media','store-assets')
    AND public.is_staff(auth.uid())
  );
DROP POLICY IF EXISTS "staff_buckets_update" ON storage.objects;
CREATE POLICY "staff_buckets_update" ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('product-images','category-images','brand-logos','banners','blog-media','store-assets')
    AND public.is_staff(auth.uid())
  );
DROP POLICY IF EXISTS "staff_buckets_delete" ON storage.objects;
CREATE POLICY "staff_buckets_delete" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('product-images','category-images','brand-logos','banners','blog-media','store-assets')
    AND public.is_staff(auth.uid())
  );

-- Avatares: usuário escreve apenas no próprio prefixo {auth.uid()}/
DROP POLICY IF EXISTS "user_avatars_self_write" ON storage.objects;
CREATE POLICY "user_avatars_self_write" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'user-avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "user_avatars_self_update" ON storage.objects;
CREATE POLICY "user_avatars_self_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'user-avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "user_avatars_self_delete" ON storage.objects;
CREATE POLICY "user_avatars_self_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'user-avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Buckets privados gerenciados por staff (shipping-labels, invoices, imports)
DROP POLICY IF EXISTS "private_buckets_staff_read" ON storage.objects;
CREATE POLICY "private_buckets_staff_read" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id IN ('shipping-labels','invoices','imports')
    AND public.is_staff(auth.uid())
  );
DROP POLICY IF EXISTS "private_buckets_staff_write" ON storage.objects;
CREATE POLICY "private_buckets_staff_write" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('shipping-labels','invoices','imports')
    AND public.is_staff(auth.uid())
  );
DROP POLICY IF EXISTS "private_buckets_staff_update" ON storage.objects;
CREATE POLICY "private_buckets_staff_update" ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('shipping-labels','invoices','imports')
    AND public.is_staff(auth.uid())
  );
DROP POLICY IF EXISTS "private_buckets_staff_delete" ON storage.objects;
CREATE POLICY "private_buckets_staff_delete" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('shipping-labels','invoices','imports')
    AND public.is_staff(auth.uid())
  );

-- =====================================================================
-- FIM
-- =====================================================================
