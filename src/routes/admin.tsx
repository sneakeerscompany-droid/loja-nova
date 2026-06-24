import { createFileRoute, Link, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X, Store, LogOut } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin")({
  ssr: false,
  component: AdminLayout,
});

const STAFF_ROLES = ["admin", "manager", "editor"];

type GateState =
  | { status: "checking" }
  | { status: "anonymous" }
  | { status: "forbidden"; email: string | null }
  | { status: "ok" };

type NavItem = { to: string; label: string; exact?: boolean };
const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Principal",
    items: [
      { to: "/admin", label: "Dashboard", exact: true },
      { to: "/admin/home", label: "Home da Loja" },
      { to: "/admin/produtos", label: "Produtos" },
      { to: "/admin/pedidos", label: "Pedidos" },
      { to: "/admin/clientes", label: "Clientes" },
      
    ],
  },
  {
    label: "Loja",
    items: [
      { to: "/admin/categorias", label: "Categorias" },
      { to: "/admin/marcas", label: "Marcas" },
      { to: "/admin/banners", label: "Banners" },
      { to: "/admin/paginas", label: "Páginas" },
      { to: "/admin/cupons", label: "Cupons" },
    ],
  },
  {
    label: "Configuração",
    items: [
      { to: "/admin/configuracoes", label: "Configurações" },
      { to: "/admin/tema", label: "Tema" },
      { to: "/admin/integracoes", label: "Integrações" },
      { to: "/admin/sistema", label: "Sistema" },
    ],
  },
];
const NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

function AdminLayout() {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [gate, setGate] = useState<GateState>({ status: "checking" });

  useEffect(() => {
    let active = true;
    async function check() {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!active) return;
      if (!user) {
        setGate({ status: "anonymous" });
        navigate({ to: "/login" });
        return;
      }
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id);
      if (!active) return;
      const isStaff = (roles ?? []).some((r) => STAFF_ROLES.includes(r.role));
      setGate(isStaff ? { status: "ok" } : { status: "forbidden", email: user.email ?? null });
    }
    check();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setGate({ status: "anonymous" });
        navigate({ to: "/login" });
      } else if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        check();
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [navigate]);

  // Close drawer on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock body scroll when drawer open
  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [open]);

  const currentLabel =
    [...NAV]
      .reverse()
      .find((i) =>
        i.exact ? pathname === i.to : pathname === i.to || pathname.startsWith(i.to + "/"),
      )?.label ?? "Admin";

  const NavList = (
    <nav className="flex flex-col gap-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {group.label}
          </p>
          {group.items.map((item) => (
            <Link
              key={item.to}
              to={item.to as "/admin"}
              activeOptions={{ exact: item.exact ?? false }}
              activeProps={{
                className:
                  "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
              }}
              className="rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );

  if (gate.status === "checking" || gate.status === "anonymous") {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
        {gate.status === "checking" ? "Verificando acesso…" : "Redirecionando para login…"}
      </div>
    );
  }

  if (gate.status === "forbidden") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="max-w-sm text-center space-y-4">
          <h1 className="text-2xl font-semibold">Acesso não autorizado</h1>
          <p className="text-sm text-muted-foreground">
            {gate.email ? (
              <>
                Você está logado como <strong>{gate.email}</strong>, mas{" "}
              </>
            ) : null}
            sua conta não tem permissão de staff (admin, manager ou editor).
          </p>
          <div className="flex gap-2 justify-center">
            <Button
              variant="outline"
              onClick={async () => {
                await supabase.auth.signOut();
                navigate({ to: "/login" });
              }}
            >
              <LogOut className="h-4 w-4 mr-1" /> Sair
            </Button>
            <Button asChild>
              <a href="/">Ir para a loja</a>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Mobile header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-2 border-b bg-card px-3 h-14">
        <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Abrir menu">
          <Menu className="h-5 w-5" />
        </Button>
        <h1 className="flex-1 truncate text-sm font-semibold text-center">{currentLabel}</h1>
        <Button variant="outline" size="sm" asChild>
          <a href="/" target="_blank" rel="noreferrer">
            <Store className="h-4 w-4 mr-1" />
            Loja
          </a>
        </Button>
      </header>

      <div className="flex">
        {/* Desktop sidebar */}
        <aside className="hidden lg:block w-60 min-h-screen border-r bg-card p-4 shrink-0">
          <div className="mb-6 flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-semibold">Admin</h1>
              <p className="text-xs text-muted-foreground">Painel da loja</p>
            </div>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" asChild>
                <a href="/" target="_blank" rel="noreferrer" title="Ver loja">
                  <Store className="h-4 w-4" />
                </a>
              </Button>
              <Button
                variant="outline"
                size="sm"
                title="Sair"
                onClick={async () => {
                  await supabase.auth.signOut();
                  navigate({ to: "/login" });
                }}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {NavList}
        </aside>

        {/* Mobile drawer */}
        <div
          className={cn(
            "lg:hidden fixed inset-0 z-40 transition-opacity",
            open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
          )}
          aria-hidden={!open}
        >
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside
            className={cn(
              "absolute left-0 top-0 h-full w-72 max-w-[85vw] bg-card border-r p-4 overflow-y-auto shadow-xl transition-transform",
              open ? "translate-x-0" : "-translate-x-full",
            )}
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-lg font-semibold">Admin</h1>
                <p className="text-xs text-muted-foreground">Painel da loja</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpen(false)}
                aria-label="Fechar menu"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            {NavList}
          </aside>
        </div>

        <main className="flex-1 min-w-0 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
      <Toaster />
    </div>
  );
}
