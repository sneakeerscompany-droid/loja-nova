import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useCustomers } from "@/hooks/useCustomers";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/admin/clientes/")({
  component: ClientesPage,
});

function fmtMoney(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function ClientesPage() {
  const [search, setSearch] = useState("");
  const { data, isLoading } = useCustomers({ search: search || undefined });
  const list = data ?? [];

  return (
    <div className="space-y-6 max-w-5xl">
      <header>
        <h1 className="text-2xl font-semibold">Clientes</h1>
        <p className="text-sm text-muted-foreground">
          Base de clientes com histórico de pedidos.
        </p>
      </header>

      <Input
        placeholder="Buscar por nome ou e-mail…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Carregando…</p>
          ) : list.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">Nenhum cliente.</p>
          ) : (
            <ul className="divide-y">
              {list.map((c) => (
                <li key={c.id}>
                  <Link
                    to="/admin/clientes/$id"
                    params={{ id: c.id }}
                    className="flex items-center justify-between px-4 py-3 hover:bg-accent"
                  >
                    <div>
                      <div className="text-sm font-medium">{c.name ?? "Sem nome"}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.email ?? "—"} {c.phone ? `· ${c.phone}` : ""}
                      </div>
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                      <div>{c.total_orders} pedidos</div>
                      <div className="font-medium text-foreground">{fmtMoney(c.total_spent)}</div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
