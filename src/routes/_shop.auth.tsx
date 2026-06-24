import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUser } from "@/hooks/useAuth";

export const Route = createFileRoute("/_shop/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuthUser();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) navigate({ to: "/minha-conta" });
  }, [authLoading, user, navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === "login") {
        const { error: e1 } = await supabase.auth.signInWithPassword({ email, password });
        if (e1) {
          setError(e1.message);
          return;
        }
        navigate({ to: "/minha-conta" });
      } else {
        const { data, error: e2 } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/minha-conta`,
            data: { full_name: name || undefined },
          },
        });
        if (e2) {
          setError(e2.message);
          return;
        }
        if (data.session) {
          navigate({ to: "/minha-conta" });
        } else {
          setInfo("Conta criada! Verifique seu e-mail para confirmar o cadastro.");
        }
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6 py-8">
      <h1 className="text-2xl font-bold">{mode === "login" ? "Entrar" : "Criar conta"}</h1>

      <div className="flex gap-2 rounded-lg border p-1 text-sm">
        <button
          type="button"
          onClick={() => setMode("login")}
          className={`flex-1 rounded-md px-3 py-1.5 font-medium ${mode === "login" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
        >
          Entrar
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={`flex-1 rounded-md px-3 py-1.5 font-medium ${mode === "signup" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
        >
          Criar conta
        </button>
      </div>

      <form onSubmit={onSubmit} className="space-y-3 rounded-xl border bg-card p-4">
        {mode === "signup" && (
          <div className="space-y-1">
            <label className="text-xs font-medium" htmlFor="name">Nome</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              autoComplete="name"
            />
          </div>
        )}
        <div className="space-y-1">
          <label className="text-xs font-medium" htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            autoComplete="email"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium" htmlFor="password">Senha</label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
        </div>

        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        {info && <p className="text-sm text-green-600" role="status">{info}</p>}

        <button
          type="submit"
          disabled={busy}
          className="h-10 w-full rounded-md bg-primary text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {busy ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"}
        </button>

        <p className="pt-1 text-center text-xs text-muted-foreground">
          <Link to="/" className="hover:underline">← Voltar para a loja</Link>
        </p>
      </form>
    </div>
  );
}
