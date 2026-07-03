"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function sendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    setLoading(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <button
        onClick={() => router.push("/")}
        className="mb-6 self-start text-sm text-slate-500 hover:text-slate-300"
      >
        ← Back
      </button>

      <h1 className="font-display text-3xl text-slate-100">Welcome to SciVerse</h1>
      <p className="mt-2 text-sm text-slate-400">
        Enter your email and we&apos;ll send you a magic sign-in link.
      </p>

      {sent ? (
        <p className="mt-8 rounded-xl border border-bio/40 bg-panel p-4 text-sm text-bio">
          Check your inbox — a sign-in link is on its way to {email}.
        </p>
      ) : (
        <form onSubmit={sendMagicLink} className="mt-8 space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@school.edu"
            className="w-full rounded-lg border border-panel-edge bg-panel px-4 py-3 text-slate-100 outline-none focus:border-bio"
          />
          {error && <p className="text-sm text-atom">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-bio py-3 font-medium text-void hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Sending…" : "Send magic link"}
          </button>
        </form>
      )}
    </main>
  );
}
