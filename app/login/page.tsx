"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ToastProvider";

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      toast.error("Missing credentials", "Enter both email and password.");
      return;
    }

    if (mode === "signup" && password.length < 6) {
      toast.error(
        "Password too short",
        "Use at least 6 characters for your agent password."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createClient();

      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) {
          toast.error("Sign in failed", error.message);
          return;
        }

        toast.success("Signed in", "Loading your unified inbox...");
        router.push("/inbox");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });

        if (error) {
          toast.error("Could not create account", error.message);
          return;
        }

        if (data.session) {
          toast.success("Account created", "Redirecting to your inbox...");
          router.push("/inbox");
          router.refresh();
        } else {
          toast.info(
            "Check your email",
            "Confirm your email address, then sign in."
          );
          setMode("signin");
        }
      }
    } catch (err) {
      toast.error(
        "Authentication error",
        err instanceof Error ? err.message : "Unexpected error occurred."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10"
      style={{
        backgroundColor: "#eef3f2",
        backgroundImage:
          "radial-gradient(rgba(15, 23, 42, 0.06) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {/* Ambient background glows */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="animate-orb absolute -top-24 -left-24 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl" />
        <div
          className="animate-orb absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-emerald-300/25 blur-3xl"
          style={{ animationDelay: "-7s" }}
        />
      </div>

      <div className="animate-fade-up relative w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl shadow-teal-950/15 ring-1 ring-teal-950/10 md:grid md:grid-cols-12">
        {/* Left Brand Panel */}
        <section
          className="relative flex flex-col justify-between overflow-hidden p-8 text-white sm:p-10 md:col-span-5"
          style={{
            background:
              "linear-gradient(155deg, #0b2f2d 0%, #115e59 55%, #0d4a46 100%)",
          }}
        >
          <div aria-hidden="true" className="auth-grid absolute inset-0" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -bottom-16 h-64 w-64 rounded-full bg-teal-300/20 blur-3xl"
          />

          <div className="stagger relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.18em] text-teal-100 uppercase">
              <span className="live-dot" />
              Agent Workspace
            </p>
            <h1 className="font-brand mt-5 text-5xl font-bold tracking-[-0.05em] text-white sm:text-[54px]">
              Gup<span className="text-gradient">Shup</span>
            </h1>
            <p className="mt-3 max-w-[16rem] text-sm leading-relaxed text-teal-100/90">
              Unified Customer Communication System
            </p>
          </div>

          <div className="relative z-10 mt-10 space-y-4 border-t border-white/15 pt-6">
            <p className="text-xs font-medium text-teal-100/85">
              One desk for every customer conversation:
            </p>
            <div className="stagger grid grid-cols-2 gap-2.5 text-xs font-medium text-white/95">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/15">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                <span>WhatsApp</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/15">
                <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]" />
                <span>SMS</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/15">
                <span className="h-2 w-2 rounded-full bg-indigo-300 shadow-[0_0_8px_rgba(165,180,252,0.9)]" />
                <span>Email</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/15">
                <span className="h-2 w-2 rounded-full bg-sky-300 shadow-[0_0_8px_rgba(125,211,252,0.9)]" />
                <span>Web Chat</span>
              </div>
            </div>
          </div>
        </section>

        {/* Right Form Panel */}
        <section className="stagger flex flex-col justify-center bg-white p-7 sm:p-10 md:col-span-7">
          <div className="mb-6">
            <h2 className="font-brand text-3xl font-bold tracking-tight text-slate-900">
              {mode === "signin" ? "Welcome back" : "Create agent account"}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              {mode === "signin"
                ? "Sign in to open your live multi-channel inbox."
                : "Register a support agent account to access the inbox."}
            </p>
          </div>

          <div className="mb-6 flex rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200/60">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-all duration-200 focus:outline-none ${mode === "signin"
                  ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                  : "text-slate-500 hover:text-slate-800"
                }`}
            >
              Agent sign in
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-all duration-200 focus:outline-none ${mode === "signup"
                  ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                  : "text-slate-500 hover:text-slate-800"
                }`}
            >
              Create account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-[13px] font-medium text-slate-700"
              >
                Work email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="agent@gupshup.app"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-slate-300 focus:border-teal-700 focus:bg-white focus:ring-4 focus:ring-teal-700/10 focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-[13px] font-medium text-slate-700"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-xs font-medium text-teal-800 transition-colors hover:text-teal-950"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={
                  mode === "signin" ? "current-password" : "new-password"
                }
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-slate-300 focus:border-teal-700 focus:bg-white focus:ring-4 focus:ring-teal-700/10 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-teal-700 to-teal-800 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-900/25 transition-all duration-200 hover:-translate-y-px hover:from-teal-800 hover:to-teal-900 hover:shadow-xl active:translate-y-0 active:scale-[0.98] focus-visible:ring-4 focus-visible:ring-teal-700/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  <span>
                    {mode === "signin" ? "Signing in..." : "Creating account..."}
                  </span>
                </>
              ) : mode === "signin" ? (
                "Sign in to inbox"
              ) : (
                "Create agent account"
              )}
            </button>
          </form>

          <p className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-slate-500">
            Testing customer web chat?{" "}
            <Link
              href="/widget"
              className="font-semibold text-teal-800 underline underline-offset-2 transition-colors hover:text-teal-950"
            >
              Open public customer widget
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}