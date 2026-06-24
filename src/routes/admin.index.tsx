import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Banknote,
  ShoppingBag,
  Users,
  Receipt,
  Clock,
  AlertTriangle,
  Package,
  ArrowUpRight,
} from "lucide-react";
import { useOrders } from "@/hooks/useOrders";
import { useProducts } from "@/hooks/useProducts";
import { useCustomers } from "@/hooks/useCustomers";
import { useStockAlerts } from "@/hooks/useInventory";
import { useSystemErrors } from "@/hooks/useSystem";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

const PAID_STATUSES = ["paid", "processing", "shipped", "delivered"] as const;

function fmtBRL(n: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n ?? 0);
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}
function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function initials(name?: string | null) {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");
}

function AdminDashboard() {
  const orders = useOrders({ limit: 500 });
  const products = useProducts({ limit: 500 });
  const customers = useCustomers({ limit: 500 });
  const alerts = useStockAlerts({ unresolvedOnly: true });
  const errors = useSystemErrors(6);

  const ordersList = orders.data ?? [];
  const customersList = customers.data ?? [];
  const productsList = products.data ?? [];

  const stats = useMemo(() => {
    const paid = ordersList.filter((o) => PAID_STATUSES.includes(o.status as typeof PAID_STATUSES[number]));
    const revenue = paid.reduce((s, o) => s + Number(o.total ?? 0), 0);
    const pending = ordersList.filter((o) => o.status === "pending").length;
    const avgTicket = paid.length ? revenue / paid.length : 0;
    return {
      revenue,
      ordersCount: ordersList.length,
      paidCount: paid.length,
      pending,
      avgTicket,
      customers: customersList.length,
      activeProducts: productsList.filter((p) => p.active).length,
      lowStock: (alerts.data ?? []).length,
    };
  }, [ordersList, customersList, productsList, alerts.data]);

  // série dos últimos 30 dias
  const chart = useMemo(() => {
    const days: { key: string; label: string; revenue: number; orders: number }[] = [];
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push({ key, label: fmtDate(d.toISOString()), revenue: 0, orders: 0 });
    }
    const map = new Map(days.map((d) => [d.key, d]));
    for (const o of ordersList) {
      const key = (o.created_at ?? "").slice(0, 10);
      const bucket = map.get(key);
      if (!bucket) continue;
      bucket.orders += 1;
      if (PAID_STATUSES.includes(o.status as typeof PAID_STATUSES[number])) {
        bucket.revenue += Number(o.total ?? 0);
      }
    }
    return days;
  }, [ordersList]);

  const recentOrders = ordersList.slice(0, 6);

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Painel</p>
          <h1 className="text-3xl font-bold tracking-tight">Visão geral</h1>
        </div>
        <p className="text-xs text-muted-foreground hidden sm:block">
          Atualizado em {new Date().toLocaleString("pt-BR")}
        </p>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi
          icon={<Banknote className="h-4 w-4" />}
          label="Receita"
          value={fmtBRL(stats.revenue)}
          hint={`${stats.paidCount} pedido(s) pago(s)`}
          accent="from-emerald-500/20 to-emerald-500/0"
          to="/admin/pedidos"
        />
        <Kpi
          icon={<ShoppingBag className="h-4 w-4" />}
          label="Pedidos"
          value={String(stats.ordersCount)}
          hint={`${stats.pending} pendente(s)`}
          accent="from-blue-500/20 to-blue-500/0"
          to="/admin/pedidos"
        />
        <Kpi
          icon={<Receipt className="h-4 w-4" />}
          label="Ticket médio"
          value={fmtBRL(stats.avgTicket)}
          hint="Por pedido pago"
          accent="from-violet-500/20 to-violet-500/0"
          to="/admin/pedidos"
        />
        <Kpi
          icon={<Users className="h-4 w-4" />}
          label="Clientes"
          value={String(stats.customers)}
          hint="Base ativa"
          accent="from-amber-500/20 to-amber-500/0"
          to="/admin/clientes"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle className="text-base">Receita · últimos 30 dias</CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Pedidos pagos, em separação, enviados e entregues
              </p>
            </div>
            <Badge variant="outline">{fmtBRL(stats.revenue)}</Badge>
          </CardHeader>
          <CardContent className="pl-0">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chart} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.4} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" interval={4} />
                  <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" width={50}
                    tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v))} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    formatter={(v: number, n) => [n === "revenue" ? fmtBRL(v) : v, n === "revenue" ? "Receita" : "Pedidos"]}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="var(--primary)" fill="url(#rev)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <MiniStat
            icon={<Clock className="h-4 w-4 text-amber-600" />}
            label="Pedidos pendentes"
            value={String(stats.pending)}
            hint="Aguardando pagamento"
            to="/admin/pedidos"
          />
          <MiniStat
            icon={<Package className="h-4 w-4 text-blue-600" />}
            label="Produtos ativos"
            value={String(stats.activeProducts)}
            hint={`${productsList.length} no catálogo`}
            to="/admin/produtos"
          />
          <MiniStat
            icon={<AlertTriangle className="h-4 w-4 text-red-600" />}
            label="Estoque baixo"
            value={String(stats.lowStock)}
            hint="Alertas abertos"
            to="/admin/produtos"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Últimos pedidos</CardTitle>
            <Link to="/admin/pedidos" className="text-xs text-primary hover:underline inline-flex items-center gap-1">
              Ver todos <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {orders.isLoading ? (
              <p className="p-4 text-sm text-muted-foreground">Carregando…</p>
            ) : recentOrders.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">Nenhum pedido ainda.</p>
            ) : (
              <ul className="divide-y">
                {recentOrders.map((o) => (
                  <li key={o.id}>
                    <Link
                      to="/admin/pedidos/$id"
                      params={{ id: o.id }}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-accent/40 transition"
                    >
                      <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-primary/20 to-primary/5 text-xs font-semibold text-primary shrink-0">
                        {initials(o.customer_name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-medium truncate">{o.customer_name ?? "—"}</span>
                          <span className="text-muted-foreground truncate">· {o.number ?? o.id.slice(0, 8)}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">{fmtDateTime(o.created_at)}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-semibold">{fmtBRL(Number(o.total ?? 0))}</div>
                        <StatusBadge status={o.status} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Alertas do sistema</CardTitle></CardHeader>
          <CardContent>
            {errors.isLoading ? (
              <p className="text-sm text-muted-foreground">Carregando…</p>
            ) : (errors.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Sem alertas recentes. ✨</p>
            ) : (
              <ul className="space-y-2">
                {(errors.data ?? []).map((e) => (
                  <li key={e.id} className="rounded-md border border-red-500/20 bg-red-500/5 p-2 text-xs">
                    <div className="font-medium truncate text-red-700 dark:text-red-300">{e.message ?? "Erro"}</div>
                    <div className="text-muted-foreground">{fmtDateTime(e.occurred_at)}</div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Kpi({
  icon, label, value, hint, accent, to,
}: {
  icon: React.ReactNode; label: string; value: string; hint: string; accent: string; to: string;
}) {
  return (
    <Link to={to} className="group">
      <Card className={cn("relative overflow-hidden transition hover:shadow-md hover:-translate-y-0.5")}>
        <div className={cn("absolute inset-0 bg-gradient-to-br opacity-70 pointer-events-none", accent)} />
        <CardContent className="relative p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
            <span className="grid h-7 w-7 place-items-center rounded-md bg-background/60 text-foreground/70">{icon}</span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight">{value}</div>
          <div className="text-xs text-muted-foreground mt-0.5">{hint}</div>
        </CardContent>
      </Card>
    </Link>
  );
}

function MiniStat({
  icon, label, value, hint, to,
}: { icon: React.ReactNode; label: string; value: string; hint: string; to: string }) {
  return (
    <Link to={to}>
      <Card className="transition hover:bg-accent/30">
        <CardContent className="p-3 flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-muted">{icon}</span>
          <div className="flex-1 min-w-0">
            <div className="text-xs text-muted-foreground">{label}</div>
            <div className="text-lg font-semibold leading-tight">{value}</div>
            <div className="text-[11px] text-muted-foreground truncate">{hint}</div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    paid: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    processing: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
    shipped: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
    delivered: "bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-600/30",
    canceled: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
    refunded: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
    payment_failed: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
  };
  const labels: Record<string, string> = {
    pending: "Pendente",
    paid: "Pago",
    processing: "Em separação",
    shipped: "Enviado",
    delivered: "Entregue",
    canceled: "Cancelado",
    refunded: "Reembolsado",
    payment_failed: "Falha no pagamento",
  };
  return (
    <span className={cn("inline-block mt-1 text-[10px] uppercase tracking-wide border px-1.5 py-0.5 rounded", map[status] ?? "bg-muted")}>
      {labels[status] ?? status}
    </span>
  );

}
