import { createServerFn } from "@tanstack/react-start";

export interface CheckoutItemInput {
  productId: string;
  variantId?: string | null;
  variationOptionId?: string | null;
  quantity: number;
}


export interface CheckoutCustomerInput {
  name: string;
  email: string;
  phone: string;
  document?: string | null;
}

export interface CheckoutAddressInput {
  cep: string;
  street: string;
  number: string;
  complement?: string | null;
  neighborhood: string;
  city: string;
  state: string;
}

export interface CheckoutShippingInput {
  /** "pickup" para retirada local, ou "melhorenvio" para serviço cotado. */
  provider: "pickup" | "melhorenvio";
  /** Para melhorenvio: id do serviço retornado pela cotação. */
  serviceId?: number | null;
  /** Nome legível (CORREIOS PAC, Jadlog, etc.) ou "Retirada local". */
  serviceName: string;
  /** Preço cotado no client; será re-validado server-side. */
  price: number;
}

export interface CheckoutInput {
  items: CheckoutItemInput[];
  customer: CheckoutCustomerInput;
  address: CheckoutAddressInput;
  shipping?: CheckoutShippingInput | null;
  couponCode?: string | null;
  notes?: string | null;
}

export interface CheckoutResult {
  ok: boolean;
  orderNumber: string;
  orderId: string;
  total: number;
}

function validate(input: CheckoutInput): void {
  if (!input.items?.length) throw new Error("Carrinho vazio");
  if (input.items.length > 50) throw new Error("Carrinho excede o limite");
  for (const it of input.items) {
    if (!it.productId || typeof it.productId !== "string") throw new Error("Item inválido");
    if (!Number.isFinite(it.quantity) || it.quantity < 1 || it.quantity > 99) {
      throw new Error("Quantidade inválida");
    }
  }
  const c = input.customer;
  if (!c?.name || c.name.trim().length < 2 || c.name.length > 120) throw new Error("Nome inválido");
  if (!c?.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email) || c.email.length > 200)
    throw new Error("Email inválido");
  if (!c?.phone || c.phone.replace(/\D/g, "").length < 10) throw new Error("Telefone inválido");

  const a = input.address;
  if (!a?.cep || a.cep.replace(/\D/g, "").length !== 8) throw new Error("CEP inválido");
  if (!a?.street || a.street.length > 200) throw new Error("Rua inválida");
  if (!a?.number || a.number.length > 20) throw new Error("Número inválido");
  if (!a?.neighborhood || a.neighborhood.length > 120) throw new Error("Bairro inválido");
  if (!a?.city || a.city.length > 120) throw new Error("Cidade inválida");
  if (!a?.state || a.state.length !== 2) throw new Error("UF inválida (use 2 letras)");
}

export const createGuestOrder = createServerFn({ method: "POST" })
  .inputValidator((data: CheckoutInput) => {
    validate(data);
    return data;
  })
  .handler(async ({ data }): Promise<CheckoutResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. carrega produtos referenciados
    const productIds = Array.from(new Set(data.items.map((i) => i.productId)));
    const { data: products, error: pErr } = await supabaseAdmin
      .from("products")
      .select("id, name, slug, price, sale_price, sku, stock, active, weight, height, width, length")
      .in("id", productIds);
    if (pErr) throw new Error(pErr.message);
    if (!products || products.length !== productIds.length) throw new Error("Produto não encontrado");

    // 2. opções de variação referenciadas (1-eixo legado)
    const optionIds = data.items
      .map((i) => i.variationOptionId)
      .filter((x): x is string => !!x);
    let options: Array<{ id: string; label: string; sku: string | null; price_delta: number; stock: number; active: boolean }> = [];
    if (optionIds.length) {
      const { data: opts, error: oErr } = await supabaseAdmin
        .from("product_variation_options")
        .select("id, label, sku, price_delta, stock, active")
        .in("id", optionIds);
      if (oErr) throw new Error(oErr.message);
      options = opts ?? [];
    }

    // 2b. combinações reais (product_variants)
    const variantIds = data.items
      .map((i) => i.variantId)
      .filter((x): x is string => !!x);
    type VariantRow = {
      id: string;
      product_id: string;
      sku: string | null;
      price: number | null;
      price_delta: number;
      stock: number;
      active: boolean;
    };
    let variants: VariantRow[] = [];
    let variantLabels: Record<string, string> = {};
    if (variantIds.length) {
      const { data: vrows, error: vErr } = await supabaseAdmin
        .from("product_variants")
        .select("id, product_id, sku, price, price_delta, stock, active")
        .in("id", variantIds);
      if (vErr) throw new Error(vErr.message);
      variants = (vrows ?? []) as VariantRow[];

      const { data: links } = await supabaseAdmin
        .from("product_variant_options")
        .select("variant_id, option_id")
        .in("variant_id", variantIds);
      const allOptIds = Array.from(new Set((links ?? []).map((l) => l.option_id)));
      let optMap = new Map<string, string>();
      if (allOptIds.length) {
        const { data: oRows } = await supabaseAdmin
          .from("product_variation_options")
          .select("id, label")
          .in("id", allOptIds);
        optMap = new Map((oRows ?? []).map((o) => [o.id, o.label]));
      }
      const grouped: Record<string, string[]> = {};
      for (const l of links ?? []) {
        (grouped[l.variant_id] ||= []).push(optMap.get(l.option_id) ?? "");
      }
      variantLabels = Object.fromEntries(
        Object.entries(grouped).map(([vid, labels]) => [vid, labels.filter(Boolean).join(" / ")]),
      );
    }

    // 3. validação por item + montagem de snapshots
    type OrderItemRow = {
      product_id: string;
      variation_option_id: string | null;
      variant_id: string | null;
      name_snapshot: string;
      sku_snapshot: string | null;
      image_snapshot: string | null;
      quantity: number;
      unit_price: number;
      total_price: number;
    };
    const orderItems: OrderItemRow[] = [];
    let subtotal = 0;

    for (const it of data.items) {
      const p = products.find((x) => x.id === it.productId);
      if (!p) throw new Error("Produto não encontrado");
      if (!p.active) throw new Error(`Produto indisponível: ${p.name}`);

      let variant: VariantRow | undefined;
      let opt: typeof options[number] | undefined;
      let variantLabel = "";
      const basePrice = p.sale_price && p.sale_price > 0 && p.sale_price < p.price ? p.sale_price : p.price;
      let unit = Number(basePrice);
      let skuSnap: string | null = p.sku ?? null;
      let nameSnap = p.name;

      if (it.variantId) {
        variant = variants.find((v) => v.id === it.variantId);
        if (!variant || !variant.active) throw new Error(`Combinação indisponível em ${p.name}`);
        if (variant.product_id !== p.id) throw new Error("Combinação não pertence ao produto");
        if (variant.stock < it.quantity) throw new Error(`Estoque insuficiente em ${p.name}`);
        unit = variant.price != null ? Number(variant.price) : Number(basePrice) + Number(variant.price_delta ?? 0);
        skuSnap = variant.sku ?? p.sku ?? null;
        variantLabel = variantLabels[variant.id] ?? "";
        if (variantLabel) nameSnap = `${p.name} — ${variantLabel}`;
      } else if (it.variationOptionId) {
        opt = options.find((o) => o.id === it.variationOptionId);
        if (!opt || !opt.active) throw new Error(`Variação indisponível em ${p.name}`);
        if (opt.stock < it.quantity) throw new Error(`Estoque insuficiente em ${p.name} / ${opt.label}`);
        unit = Number(basePrice) + Number(opt.price_delta ?? 0);
        skuSnap = opt.sku ?? p.sku ?? null;
        nameSnap = `${p.name} — ${opt.label}`;
      } else {
        if ((p.stock ?? 0) < it.quantity) throw new Error(`Estoque insuficiente em ${p.name}`);
      }

      const total = unit * it.quantity;
      subtotal += total;

      const { data: imgs } = await supabaseAdmin
        .from("product_images")
        .select("bucket, path, is_main")
        .eq("product_id", p.id)
        .order("is_main", { ascending: false })
        .limit(1);
      const main = imgs?.[0];
      const image_snapshot = main ? `${main.bucket}/${main.path}` : null;

      orderItems.push({
        product_id: p.id,
        variant_id: variant?.id ?? null,
        variation_option_id: it.variationOptionId ?? null,
        name_snapshot: nameSnap,
        sku_snapshot: skuSnap,
        image_snapshot,
        quantity: it.quantity,
        unit_price: Number(unit.toFixed(2)),
        total_price: Number(total.toFixed(2)),
      });
    }


    // 4. cupom (revalida server-side)
    let discount = 0;
    let couponCode: string | null = null;
    if (data.couponCode?.trim()) {
      const code = data.couponCode.trim().toUpperCase();
      const { data: cv, error: cErr } = await supabaseAdmin.rpc("validate_coupon", {
        _code: code,
        _order_value: subtotal,
      });
      if (cErr) throw new Error(cErr.message);
      const row = Array.isArray(cv) ? cv[0] : cv;
      if (row?.valid && row?.type) {
        couponCode = row.code;
        if (row.type === "percent") discount = subtotal * (Number(row.value) / 100);
        else if (row.type === "fixed") discount = Math.min(subtotal, Number(row.value));
      }
    }

    const total = Math.max(0, subtotal - discount);

    // 5. upsert customer por email
    const phoneDigits = data.customer.phone.replace(/\D/g, "");
    const { data: existingCust } = await supabaseAdmin
      .from("customers")
      .select("id")
      .eq("email", data.customer.email)
      .maybeSingle();

    let customerId: string;
    if (existingCust?.id) {
      customerId = existingCust.id;
      await supabaseAdmin
        .from("customers")
        .update({
          name: data.customer.name,
          phone: phoneDigits,
          document: data.customer.document ?? null,
        })
        .eq("id", customerId);
    } else {
      const { data: newCust, error: cErr } = await supabaseAdmin
        .from("customers")
        .insert({
          name: data.customer.name,
          email: data.customer.email,
          phone: phoneDigits,
          document: data.customer.document ?? null,
        })
        .select("id")
        .single();
      if (cErr || !newCust) throw new Error(cErr?.message ?? "Erro ao criar cliente");
      customerId = newCust.id;
    }

    // 6. address (sempre adiciona — endereço de entrega do pedido)
    await supabaseAdmin.from("customer_addresses").insert({
      customer_id: customerId,
      name: data.customer.name,
      phone: phoneDigits,
      cep: data.address.cep.replace(/\D/g, ""),
      street: data.address.street,
      number: data.address.number,
      complement: data.address.complement ?? null,
      neighborhood: data.address.neighborhood,
      city: data.address.city,
      state: data.address.state.toUpperCase(),
      is_default: false,
    });

    // 7. frete: re-valida server-side
    let shippingTotal = 0;
    let shippingMethod: string | null = null;
    let shipmentSnapshot: { provider: string; service_id?: number; service_name: string; price: number; delivery_time?: number } | null = null;

    if (data.shipping) {
      if (data.shipping.provider === "pickup") {
        const { data: ss } = await supabaseAdmin
          .from("shipping_settings").select("local_pickup_enabled").eq("id", 1).maybeSingle();
        if (!ss?.local_pickup_enabled) throw new Error("Retirada local desativada");
        shippingTotal = 0;
        shippingMethod = "Retirada local";
        shipmentSnapshot = { provider: "pickup", service_name: "Retirada local", price: 0 };
      } else if (data.shipping.provider === "melhorenvio") {
        if (!data.shipping.serviceId) throw new Error("Serviço de frete inválido");
        // re-cotação para impedir spoof do preço
        const { getMelhorEnvioProvider } = await import("@/lib/shipping.shared.server");
        const me = await getMelhorEnvioProvider();
        if (!me) throw new Error("Melhor Envio não está disponível");
        const meProducts = data.items.map((it) => {
          const p = products.find((x) => x.id === it.productId)! as typeof products[number] & {
            weight: number | null; height: number | null; width: number | null; length: number | null;
          };
          return {
            id: p.id,
            width: Number(p.width ?? 11),
            height: Number(p.height ?? 2),
            length: Number(p.length ?? 16),
            weight: Number(p.weight ?? 0.3),
            insurance_value: Number(p.sale_price ?? p.price ?? 0),
            quantity: it.quantity,
          };
        });
        const fresh = await me.provider.quoteShipping({
          to_postal_code: data.address.cep,
          products: meProducts,
        });
        const match = fresh.find((q) => q.id === data.shipping!.serviceId);
        if (!match) throw new Error("Serviço de frete indisponível");
        shippingTotal = Number(match.price);
        shippingMethod = `${match.company.name} - ${match.name}`;
        shipmentSnapshot = {
          provider: "melhorenvio",
          service_id: match.id,
          service_name: shippingMethod,
          price: shippingTotal,
          delivery_time: match.delivery_time,
        };
      }
    }

    const finalTotal = Math.max(0, subtotal - discount) + shippingTotal;

    // 8. cria pedido (trigger gera number)
    const shippingAddress = {
      name: data.customer.name,
      phone: phoneDigits,
      cep: data.address.cep.replace(/\D/g, ""),
      street: data.address.street,
      number: data.address.number,
      complement: data.address.complement ?? null,
      neighborhood: data.address.neighborhood,
      city: data.address.city,
      state: data.address.state.toUpperCase(),
    };

    const { data: order, error: oErr } = await supabaseAdmin
      .from("orders")
      .insert({
        customer_id: customerId,
        customer_name: data.customer.name,
        customer_email: data.customer.email,
        customer_phone: phoneDigits,
        status: "pending",
        subtotal: Number(subtotal.toFixed(2)),
        discount_total: Number(discount.toFixed(2)),
        shipping_total: Number(shippingTotal.toFixed(2)),
        total: Number(finalTotal.toFixed(2)),
        coupon_code: couponCode,
        payment_method: null,
        shipping_method: shippingMethod,
        shipping_address: shippingAddress,
        billing_address: shippingAddress,
        notes: data.notes ?? null,
      })
      .select("id, number")
      .single();
    if (oErr || !order?.number) throw new Error(oErr?.message ?? "Erro ao criar pedido");

    // 9. order_items
    const itemsToInsert = orderItems.map((i) => ({ ...i, order_id: order.id }));
    const { error: iErr } = await supabaseAdmin.from("order_items").insert(itemsToInsert);
    if (iErr) throw new Error(iErr.message);

    // 10. shipment pré-criado com o serviço escolhido
    if (shipmentSnapshot) {
      await supabaseAdmin.from("shipments").insert({
        order_id: order.id,
        provider: shipmentSnapshot.provider,
        service_name: shipmentSnapshot.service_name,
        price: shipmentSnapshot.price,
        delivery_time: shipmentSnapshot.delivery_time ?? null,
        status: shipmentSnapshot.provider === "pickup" ? "pickup" : "quoted",
        raw: { service_id: shipmentSnapshot.service_id ?? null, snapshot: shipmentSnapshot } as never,
      });
    }

    return { ok: true, orderId: order.id, orderNumber: order.number, total: finalTotal };
  });
