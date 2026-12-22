import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast, Toaster } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/session";
import { setLang, useLang, useT } from "@/lib/i18n";
import { LANGS, LANG_NAMES } from "@/lib/i18n-dict";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — OTC BROKER" },
      { name: "description", content: "Sign in or create your OTC BROKER trading account." },
      { property: "og:title", content: "Sign in — OTC BROKER" },
      { property: "og:description", content: "Sign in or create your OTC BROKER trading account." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://otcbroker.space/auth" },
      { property: "og:image", content: "https://otcbroker.space/otc-broker-og.jpg" },
      { property: "og:image:secure_url", content: "https://otcbroker.space/otc-broker-og.jpg" },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "OTC BROKER" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Sign in — OTC BROKER" },
      { name: "twitter:description", content: "Sign in or create your OTC BROKER trading account." },
      { name: "twitter:image", content: "https://otcbroker.space/otc-broker-og.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://otcbroker.space/auth" }],
  }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  const { session } = useSession();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const t = useT();
  const lang = useLang();

  useEffect(() => {
    if (session) nav({ to: "/dashboard", replace: true });
  }, [session, nav]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success(t("auth.welcome"));
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: name || email.split("@")[0], language: lang },
          },
        });
        if (error) throw error;
        toast.success(t("auth.created"));
        setMode("signin");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast.success(t("auth.resetSent"));
        setMode("signin");
      }
    } catch (err: any) {
      toast.error(err.message ?? t("auth.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid place-items-center px-5 bg-background">
      <Toaster position="top-center" theme="dark" />
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div
            className="mx-auto h-16 w-16 rounded-2xl grid place-items-center text-black font-black text-xl"
            style={{ background: "linear-gradient(135deg, oklch(0.9 0.17 90), oklch(0.75 0.16 70))" }}
          >
            OB
          </div>
          <h1 className="mt-4 text-2xl font-bold">OTC BROKER</h1>
          <p className="text-sm text-muted-foreground">{t("auth.tagline")}</p>
        </div>

        <div className="rounded-2xl border border-border/60 bg-surface/60 p-5 shadow-xl">
          <div className="flex gap-1 p-1 bg-background/60 rounded-lg mb-4">
            {(["signin", "signup"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 text-sm font-semibold rounded-md transition ${
                  mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                }`}
              >
                {m === "signin" ? t("auth.signIn") : t("auth.signUp")}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} className="space-y-3">
            {mode === "signup" && <Input label={t("auth.displayName")} value={name} onChange={setName} placeholder="Jane Doe" />}
            <Input
              label={t("profile.email")}
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              required
            />
            {mode === "signup" && (
              <div>
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{t("profile.language")}</span>
                <div className="mt-1 grid grid-cols-3 gap-1 p-1 bg-background/60 rounded-lg border border-border">
                  {LANGS.map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLang(l)}
                      aria-pressed={lang === l}
                      className={`py-2 text-xs font-semibold rounded-md transition ${
                        lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {LANG_NAMES[l]}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {mode !== "forgot" && (
              <Input label={t("auth.password")} type="password" value={password} onChange={setPassword} required minLength={6} />
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-60"
            >
              {busy
                ? t("auth.wait")
                : mode === "signin"
                  ? t("auth.signIn")
                  : mode === "signup"
                    ? t("auth.create")
                    : t("auth.sendReset")}
            </button>

            {mode === "signin" && (
              <button
                type="button"
                onClick={() => setMode("forgot")}
                className="w-full text-xs text-muted-foreground hover:text-foreground"
              >
                {t("auth.forgot")}
              </button>
            )}
            {mode === "forgot" && (
              <button
                type="button"
                onClick={() => setMode("signin")}
                className="w-full text-xs text-muted-foreground hover:text-foreground"
              >
                {t("auth.backToSignIn")}
              </button>
            )}
          </form>
        </div>
        <div className="mt-6 flex justify-center gap-3 text-[11px] text-muted-foreground">
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              className={lang === l ? "font-semibold text-foreground" : "hover:text-foreground"}
            >
              {LANG_NAMES[l]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</label>
      <input
        {...rest}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
      />
    </div>
  );
}
