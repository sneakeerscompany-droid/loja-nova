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

DO $$ DECLARE r record; BEGIN
  FOR r IN SELECT id FROM public.customers LOOP
    PERFORM public.recompute_customer_aggregates(r.id);
  END LOOP;
END $$;