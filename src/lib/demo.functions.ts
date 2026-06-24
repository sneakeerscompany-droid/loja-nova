import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// =============================================================================
// DEMO DATA SEEDER
//
// Idempotente: rodar várias vezes produz o mesmo estado, sem duplicar nada.
//
// Marcadores (usados pelo clear para apagar apenas o que é demo):
//   - products:       metadata.demo = true
//   - categories:     slug com prefixo "demo-"
//   - brands:         slug com prefixo "demo-"
//   - pages:          slug com prefixo "demo-"
//   - banners:        title com prefixo "[DEMO] "
//   - product_images: vivem por cascade do produto demo
//
// Imagens demo: arquivos SVG estáticos em /public/demo/*. O banco guarda
// apenas o path curto (ex: "/demo/categories/eletronicos.svg") em uma
// linha com bucket="external", e o resolver de mídia (src/utils/media.ts)
// devolve esse path como URL relativa à origem.
// =============================================================================

const DEMO_BASE = "/demo";
const EXT = "external";

// ---------- Categorias -----------------------------------------------------

interface CatSpec {
  slug: string;
  name: string;
  file: string; // arquivo em /public/demo/categories/
}

const CATS: CatSpec[] = [
  { slug: "demo-eletronicos", name: "Eletrônicos", file: "eletronicos.jpg" },
  { slug: "demo-moda", name: "Moda", file: "moda.jpg" },
  { slug: "demo-casa", name: "Casa & Decoração", file: "casa.jpg" },
  { slug: "demo-esportes", name: "Esportes", file: "esportes.jpg" },
  { slug: "demo-beleza", name: "Beleza", file: "beleza.jpg" },
];

const catImagePath = (c: CatSpec) => `${DEMO_BASE}/categories/${c.file}`;

// ---------- Produtos -------------------------------------------------------

interface DemoProductSpec {
  slug: string;
  name: string;
  short: string;
  price: number;
  sale: number | null;
  cat: string;
  featured?: boolean;
  isNew?: boolean;
  file: string; // arquivo em /public/demo/products/
}

const PRODUCTS: DemoProductSpec[] = [
  { slug: "demo-fone-bluetooth-pro", name: "Fone Bluetooth Pro", short: "Som premium e bateria 30h", price: 599, sale: 399, cat: "demo-eletronicos", featured: true, isNew: true, file: "fone-bluetooth-pro.jpg" },
  { slug: "demo-smartwatch-fit", name: "Smartwatch Fit Series", short: "Monitor cardíaco e GPS", price: 899, sale: 699, cat: "demo-eletronicos", featured: true, file: "smartwatch-fit.jpg" },
  { slug: "demo-caixa-som-portatil", name: "Caixa de Som Portátil", short: "Bluetooth 5.0 à prova d'água", price: 349, sale: null, cat: "demo-eletronicos", isNew: true, file: "caixa-som-portatil.jpg" },
  { slug: "demo-camiseta-essencial", name: "Camiseta Essencial", short: "Algodão pima 100%", price: 89, sale: 59, cat: "demo-moda", featured: true, file: "camiseta-essencial.jpg" },
  { slug: "demo-tenis-runner", name: "Tênis Runner Air", short: "Conforto e performance", price: 459, sale: 329, cat: "demo-moda", isNew: true, file: "tenis-runner.jpg" },
  { slug: "demo-jaqueta-urban", name: "Jaqueta Urban", short: "Estilo e versatilidade", price: 599, sale: null, cat: "demo-moda", file: "jaqueta-urban.jpg" },
  { slug: "demo-luminaria-design", name: "Luminária Design", short: "LED ajustável, base metálica", price: 279, sale: 199, cat: "demo-casa", featured: true, file: "luminaria-design.jpg" },
  { slug: "demo-kit-cozinha", name: "Kit Cozinha 12 peças", short: "Antiaderente premium", price: 499, sale: null, cat: "demo-casa", isNew: true, file: "kit-cozinha.jpg" },
  { slug: "demo-bola-futebol", name: "Bola de Futebol Pro", short: "Costurada, oficial", price: 199, sale: 149, cat: "demo-esportes", file: "bola-futebol.jpg" },
  { slug: "demo-mochila-trail", name: "Mochila Trail 30L", short: "Resistente e leve", price: 389, sale: null, cat: "demo-esportes", isNew: true, file: "mochila-trail.jpg" },
  { slug: "demo-perfume-noir", name: "Perfume Noir 100ml", short: "Fragrância marcante", price: 449, sale: 299, cat: "demo-beleza", featured: true, file: "perfume-noir.jpg" },
  { slug: "demo-kit-skincare", name: "Kit Skincare Completo", short: "5 produtos essenciais", price: 359, sale: 259, cat: "demo-beleza", isNew: true, file: "kit-skincare.jpg" },
];

const productImagePath = (p: DemoProductSpec) => `${DEMO_BASE}/products/${p.file}`;

// ---------- Banners --------------------------------------------------------

interface BannerSpec {
  title: string;
  subtitle: string;
  button_text: string;
  button_link: string;
  placement: string;
  sort_order: number;
  file: string; // arquivo em /public/demo/banners/
  alt: string;
}

const BANNERS: BannerSpec[] = [
  { title: "[DEMO] Coleção Nova Estação", subtitle: "Até 40% OFF em produtos selecionados", button_text: "Comprar agora", button_link: "/categoria/demo-moda", placement: "home", sort_order: 1, file: "hero-1.jpg", alt: "Coleção Nova Estação" },
  { title: "[DEMO] Eletrônicos com Frete Grátis", subtitle: "Os melhores gadgets em ofertas exclusivas", button_text: "Ver eletrônicos", button_link: "/categoria/demo-eletronicos", placement: "home", sort_order: 2, file: "hero-2.jpg", alt: "Eletrônicos" },
  { title: "[DEMO] Beleza que inspira", subtitle: "Produtos selecionados a dedo para você", button_text: "Explorar", button_link: "/categoria/demo-beleza", placement: "home-middle", sort_order: 1, file: "middle.jpg", alt: "Beleza" },
];

const bannerImagePath = (b: BannerSpec) => `${DEMO_BASE}/banners/${b.file}`;

// ---------- Páginas --------------------------------------------------------

const PAGES = [
  { slug: "demo-sobre", title: "Sobre nós", content: "Somos uma loja de demonstração construída para você visualizar o que sua loja pode ser. Conteúdo de exemplo." },
  { slug: "demo-trocas", title: "Trocas e devoluções", content: "Você tem até 7 dias para solicitar troca ou devolução após o recebimento, conforme o Código de Defesa do Consumidor." },
  { slug: "demo-privacidade", title: "Política de privacidade", content: "Esta é uma página de exemplo. Substitua pelo conteúdo real da sua política de privacidade." },
  { slug: "demo-entrega", title: "Política de entrega", content: "Calculamos o frete com base no seu CEP. Os prazos variam conforme a transportadora." },
];

// ---------- Auth -----------------------------------------------------------

async function requireAdmin(ctx: { supabase: unknown; userId: string }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = ctx.supabase as any;
  const { data: isAdmin } = await sb.rpc("has_role", {
    _user_id: ctx.userId,
    _role: "admin",
  });
  if (!isAdmin) throw new Error("Forbidden: apenas admins podem executar.");
}

// ---------- Seed -----------------------------------------------------------

export const seedDemoStore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1) Categorias — upsert por slug
    const catIdBySlug = new Map<string, string>();
    for (const c of CATS) {
      const { data } = await supabaseAdmin
        .from("categories")
        .upsert(
          {
            slug: c.slug,
            name: c.name,
            active: true,
            sort_order: 0,
            image_bucket: EXT,
            image_path: catImagePath(c),
            image_alt: c.name,
          },
          { onConflict: "slug" },
        )
        .select("id, slug")
        .single();
      if (data) catIdBySlug.set(data.slug, data.id);
    }

    // 2) Produtos — upsert por slug. Para garantir idempotência das imagens,
    //    apagamos TODAS as imagens demo antes do laço e inserimos 1 por
    //    produto em seguida. Assim 2 chamadas seguidas resultam em
    //    exatamente 12 product_images, não 24.
    const slugs = PRODUCTS.map((p) => p.slug);
    const { data: existingDemo } = await supabaseAdmin
      .from("products")
      .select("id")
      .in("slug", slugs);
    const existingIds = (existingDemo ?? []).map((p) => p.id);
    if (existingIds.length) {
      await supabaseAdmin.from("product_images").delete().in("product_id", existingIds);
    }

    let upserted = 0;
    for (const p of PRODUCTS) {
      const categoryId = catIdBySlug.get(p.cat) ?? null;
      const { data: prod } = await supabaseAdmin
        .from("products")
        .upsert(
          {
            slug: p.slug,
            name: p.name,
            short_description: p.short,
            description: p.short,
            price: p.price,
            sale_price: p.sale,
            stock: 50,
            min_stock: 5,
            category_id: categoryId,
            active: true,
            featured: !!p.featured,
            new_product: !!p.isNew,
            metadata: { demo: true },
          },
          { onConflict: "slug" },
        )
        .select("id")
        .single();
      if (!prod) continue;
      upserted++;

      await supabaseAdmin.from("product_images").insert({
        product_id: prod.id,
        bucket: EXT,
        path: productImagePath(p),
        alt_text: p.name,
        is_main: true,
        sort_order: 0,
      });
    }

    // 3) Banners — sem unique key natural; apagamos os "[DEMO] %" e inserimos
    //    de novo. Resultado: sempre exatamente BANNERS.length banners demo.
    await supabaseAdmin.from("banners").delete().like("title", "[DEMO]%");
    for (const b of BANNERS) {
      await supabaseAdmin.from("banners").insert({
        title: b.title,
        subtitle: b.subtitle,
        button_text: b.button_text,
        button_link: b.button_link,
        placement: b.placement,
        active: true,
        sort_order: b.sort_order,
        desktop_bucket: EXT,
        desktop_path: bannerImagePath(b),
        desktop_alt: b.alt,
        mobile_bucket: EXT,
        mobile_path: bannerImagePath(b),
        mobile_alt: b.alt,
      });
    }

    // 4) Páginas — upsert por slug
    for (const pg of PAGES) {
      await supabaseAdmin.from("pages").upsert(
        { slug: pg.slug, title: pg.title, content: pg.content, published: true },
        { onConflict: "slug" },
      );
    }

    return {
      ok: true,
      categories: CATS.length,
      products: upserted,
      banners: BANNERS.length,
      pages: PAGES.length,
    };
  });

// ---------- Clear ----------------------------------------------------------
// Remove apenas o que está marcado como demo. Dados reais (sem prefixo
// "demo-" nos slugs, sem "[DEMO]" no título, sem metadata.demo=true) ficam
// intocados.

export const clearDemoStore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1) produtos demo (cascade apaga product_images, product_videos, etc).
    //    Apagamos images explicitamente antes por garantia, caso alguma FK
    //    não esteja com ON DELETE CASCADE.
    const { data: demoProducts } = await supabaseAdmin
      .from("products")
      .select("id")
      .contains("metadata", { demo: true });
    const prodIds = (demoProducts ?? []).map((p) => p.id);
    if (prodIds.length) {
      await supabaseAdmin.from("product_images").delete().in("product_id", prodIds);
      await supabaseAdmin.from("products").delete().in("id", prodIds);
    }

    // 2) banners demo
    const { count: banCount } = await supabaseAdmin
      .from("banners")
      .delete({ count: "exact" })
      .like("title", "[DEMO]%");

    // 3) páginas demo
    const { count: pageCount } = await supabaseAdmin
      .from("pages")
      .delete({ count: "exact" })
      .like("slug", "demo-%");

    // 4) categorias demo (após produtos, FK SET NULL)
    const { count: catCount } = await supabaseAdmin
      .from("categories")
      .delete({ count: "exact" })
      .like("slug", "demo-%");

    // 5) brands demo
    await supabaseAdmin.from("brands").delete().like("slug", "demo-%");

    return {
      ok: true,
      products: prodIds.length,
      banners: banCount ?? 0,
      pages: pageCount ?? 0,
      categories: catCount ?? 0,
    };
  });
