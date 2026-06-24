import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import { useCoupons, useCreateCoupon, useUpdateCoupon, useDeleteCoupon } from "@/hooks/useCoupons";
import type { Coupon, CouponType } from "@/types/coupon";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/admin/cupons")({
  component: CuponsPage,
});

type FormState = {
  code: string;
  type: CouponType;
  value: number;
  min_order_value: string;
  max_uses: string;
  starts_at: string;
  ends_at: string;
  active: boolean;
};

const empty = (): FormState => ({
  code: "", type: "percent", value: 0,
  min_order_value: "", max_uses: "",
  starts_at: "", ends_at: "", active: true,
});

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function fromDatetimeLocal(v: string): string | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function CuponsPage() {
  const list = useCoupons();
  const create = useCreateCoupon();
  const update = useUpdateCoupon();
  const remove = useDeleteCoupon();

  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState<FormState>(empty());

  useEffect(() => {
    if (editing) {
      setForm({
        code: editing.code, type: editing.type, value: editing.value,
        min_order_value: editing.min_order_value != null ? String(editing.min_order_value) : "",
        max_uses: editing.max_uses != null ? String(editing.max_uses) : "",
        starts_at: toDatetimeLocal(editing.starts_at),
        ends_at: toDatetimeLocal(editing.ends_at),
        active: editing.active,
      });
    } else setForm(empty());
  }, [editing]);

  function set<K extends keyof FormState>(k: K, v: FormState[K]) { setForm((f) => ({ ...f, [k]: v })); }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const payload = {
      code: form.code.trim().toUpperCase(),
      type: form.type,
      value: Number(form.value) || 0,
      min_order_value: form.min_order_value ? Number(form.min_order_value) : null,
      max_uses: form.max_uses ? Number(form.max_uses) : null,
      starts_at: fromDatetimeLocal(form.starts_at),
      ends_at: fromDatetimeLocal(form.ends_at),
      active: form.active,
    };
    const opts = {
      onSuccess: () => { toast({ title: "Salvo" }); setEditing(null); },
      onError: (err: unknown) => toast({ title: "Erro", description: String(err), variant: "destructive" as const }),
    };
    if (editing) update.mutate({ id: editing.id, patch: payload }, opts);
    else create.mutate(payload, opts);
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Cupons</h1>
          <p className="text-sm text-muted-foreground">Cupons de desconto e frete grátis.</p>
        </div>
        {editing && <Button variant="outline" onClick={() => setEditing(null)}>Novo cupom</Button>}
      </header>

      <Card>
        <CardHeader><CardTitle>{editing ? `Editar: ${editing.code}` : "Novo cupom"}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Código</Label>
              <Input className="mt-1.5" value={form.code}
                onChange={(e) => set("code", e.target.value.toUpperCase())} placeholder="BEMVINDO10" />
            </div>
            <div>
              <Label>Tipo</Label>
              <select className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm"
                value={form.type} onChange={(e) => set("type", e.target.value as CouponType)}>
                <option value="percent">Percentual (%)</option>
                <option value="fixed">Valor fixo (R$)</option>
                <option value="free_shipping">Frete grátis</option>
              </select>
            </div>
            <div>
              <Label>Valor</Label>
              <Input className="mt-1.5" type="number" step="0.01" value={form.value}
                onChange={(e) => set("value", Number(e.target.value) || 0)}
                disabled={form.type === "free_shipping"} />
            </div>
            <div>
              <Label>Pedido mínimo (R$)</Label>
              <Input className="mt-1.5" type="number" step="0.01" value={form.min_order_value}
                onChange={(e) => set("min_order_value", e.target.value)} placeholder="opcional" />
            </div>
            <div>
              <Label>Limite de uso</Label>
              <Input className="mt-1.5" type="number" value={form.max_uses}
                onChange={(e) => set("max_uses", e.target.value)} placeholder="ilimitado" />
            </div>
            <div className="flex items-end gap-2">
              <Checkbox checked={form.active} onCheckedChange={(v) => set("active", Boolean(v))} />
              <span className="text-sm">Ativo</span>
            </div>
            <div>
              <Label>Início</Label>
              <Input className="mt-1.5" type="datetime-local" value={form.starts_at}
                onChange={(e) => set("starts_at", e.target.value)} />
            </div>
            <div>
              <Label>Fim</Label>
              <Input className="mt-1.5" type="datetime-local" value={form.ends_at}
                onChange={(e) => set("ends_at", e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <Button type="submit" disabled={create.isPending || update.isPending}>
                {editing ? "Salvar alterações" : "Criar cupom"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Cupons cadastrados</CardTitle></CardHeader>
        <CardContent>
          {list.isLoading ? <p className="text-sm text-muted-foreground">Carregando…</p>
            : (list.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">Nenhum cupom.</p>
            : (
              <ul className="divide-y">
                {(list.data ?? []).map((c) => (
                  <li key={c.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-medium text-sm">{c.code}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.type === "percent" && `${c.value}% off`}
                        {c.type === "fixed" && `R$ ${c.value.toFixed(2)} off`}
                        {c.type === "free_shipping" && "Frete grátis"}
                        {" · "}usos {c.uses_count}{c.max_uses ? `/${c.max_uses}` : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={c.active ? "default" : "outline"}>{c.active ? "Ativo" : "Inativo"}</Badge>
                      <Button size="sm" variant="outline" onClick={() => update.mutate({ id: c.id, patch: { active: !c.active } })}>
                        {c.active ? "Desativar" : "Ativar"}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditing(c)}>Editar</Button>
                      <Button size="sm" variant="destructive" onClick={() => {
                        if (confirm(`Excluir "${c.code}"?`)) remove.mutate(c.id);
                      }}>Excluir</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
