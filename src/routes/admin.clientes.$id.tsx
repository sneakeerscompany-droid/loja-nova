import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useCustomer, useCustomerAddresses } from "@/hooks/useCustomers";
import { useOrders } from "@/hooks/useOrders";
import {
  useCustomerTags,
  useAddCustomerTag,
  useRemoveCustomerTag,
  useCustomerNotes,
  useAddCustomerNote,
  useDeleteCustomerNote,
} from "@/hooks/useCrm";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/admin/clientes/$id")({
  component: ClienteDetailPage,
});

function fmtMoney(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("pt-BR");
}

function ClienteDetailPage() {
  const { id } = Route.useParams();
  const customer = useCustomer(id);
  const addresses = useCustomerAddresses(id);
  const orders = useOrders({ customerId: id });
  const tags = useCustomerTags(id);
  const notes = useCustomerNotes(id);

  const addTag = useAddCustomerTag();
  const removeTag = useRemoveCustomerTag();
  const addNote = useAddCustomerNote();
  const deleteNote = useDeleteCustomerNote();


  const [tagInput, setTagInput] = useState("");
  const [noteInput, setNoteInput] = useState("");

  if (customer.isLoading) return <p className="text-sm text-muted-foreground">Carregando…</p>;
  if (!customer.data) return <p className="text-sm text-muted-foreground">Cliente não encontrado.</p>;
  const c = customer.data;

  

  return (
    <div className="space-y-6 max-w-5xl">
      <header>
        <Link to="/admin/clientes" className="text-xs text-muted-foreground hover:underline">
          ← Voltar para clientes
        </Link>
        <h1 className="text-2xl font-semibold mt-1">{c.name ?? "Sem nome"}</h1>
        <p className="text-sm text-muted-foreground">{c.email ?? "—"}</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="p-4">
          <div className="text-xs text-muted-foreground">Total gasto</div>
          <div className="text-xl font-semibold">{fmtMoney(c.total_spent)}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="text-xs text-muted-foreground">Pedidos</div>
          <div className="text-xl font-semibold">{c.total_orders}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="text-xs text-muted-foreground">Último pedido</div>
          <div className="text-sm font-medium">{c.last_order_at ? fmtDate(c.last_order_at) : "—"}</div>
        </CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Dados</CardTitle></CardHeader>
        <CardContent className="text-sm space-y-1">
          <div>Telefone: <span className="font-medium">{c.phone ?? "—"}</span></div>
          <div>Documento: <span className="font-medium">{c.document ?? "—"}</span></div>
          <div className="text-xs text-muted-foreground">Cadastrado em {fmtDate(c.created_at)}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Endereços</CardTitle></CardHeader>
        <CardContent>
          {addresses.isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando…</p>
          ) : (addresses.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum endereço.</p>
          ) : (
            <ul className="divide-y">
              {(addresses.data ?? []).map((a) => (
                <li key={a.id} className="py-2 text-sm">
                  {a.is_default && <Badge className="mb-1">Padrão</Badge>}
                  <div>{a.name ?? c.name ?? ""}</div>
                  <div className="text-muted-foreground">
                    {a.street}, {a.number} {a.complement ? `— ${a.complement}` : ""}
                  </div>
                  <div className="text-muted-foreground">
                    {a.neighborhood} · {a.city} - {a.state} · CEP {a.cep}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>




      <Card>
        <CardHeader><CardTitle>Tags</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(tags.data ?? []).map((t) => (
              <Badge key={t.id} variant="secondary" className="gap-1">
                {t.tag}
                <button
                  type="button"
                  onClick={() => removeTag.mutate(t.id)}
                  className="ml-1 hover:text-destructive"
                  aria-label={`Remover tag ${t.tag}`}
                >×</button>
              </Badge>
            ))}
            {(tags.data ?? []).length === 0 && (
              <span className="text-sm text-muted-foreground">Sem tags.</span>
            )}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!tagInput.trim()) return;
              addTag.mutate(
                { customerId: id, tag: tagInput.trim() },
                { onSuccess: () => setTagInput("") },
              );
            }}
          >
            <Input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="Adicionar tag…"
              className="max-w-xs"
            />
            <Button type="submit" size="sm" disabled={addTag.isPending}>Adicionar</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Notas internas</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!noteInput.trim()) return;
              addNote.mutate(
                { customerId: id, body: noteInput.trim() },
                { onSuccess: () => setNoteInput("") },
              );
            }}
          >
            <Textarea
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              rows={3}
              placeholder="Escreva uma nota interna…"
            />
            <Button type="submit" size="sm" disabled={addNote.isPending}>Adicionar nota</Button>
          </form>
          {(notes.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">Sem notas.</p>
          ) : (
            <ul className="divide-y">
              {(notes.data ?? []).map((n) => (
                <li key={n.id} className="py-2 text-sm">
                  <div className="whitespace-pre-wrap">{n.body}</div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-muted-foreground">{fmtDate(n.created_at)}</span>
                    <Button size="sm" variant="ghost" onClick={() => deleteNote.mutate(n.id)}>
                      Excluir
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Histórico de pedidos</CardTitle></CardHeader>
        <CardContent className="p-0">
          {orders.isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Carregando…</p>
          ) : (orders.data ?? []).length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">Sem pedidos.</p>
          ) : (
            <ul className="divide-y">
              {(orders.data ?? []).map((o) => (
                <li key={o.id}>
                  <Link
                    to="/admin/pedidos/$id"
                    params={{ id: o.id }}
                    className="flex items-center justify-between px-4 py-3 hover:bg-accent"
                  >
                    <div>
                      <div className="text-sm font-medium">{o.number ?? o.id.slice(0, 8)}</div>
                      <div className="text-xs text-muted-foreground">{fmtDate(o.created_at)}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm">{fmtMoney(o.total)}</span>
                      <Badge>{o.status}</Badge>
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
