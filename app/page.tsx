import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getEntitlement } from "@/lib/entitlements";
import { GAMES } from "@/lib/types";
import { PortalCard } from "@/components/PortalCard";
import { SoundToggle } from "@/components/SoundToggle";

export default async function HubPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { tier } = await getEntitlement();

  let streak = 0;
  let displayName = "Explorer";
  if (user) {
    const [{ data: s }, { data: p }] = await Promise.all([
      supabase.from("streaks").select("current_streak").eq("user_id", user.id).maybeSingle(),
      supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    ]);
    streak = s?.current_streak ?? 0;
    displayName = p?.display_name ?? "Explorer";
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      {/* ── Top bar ─────────────────────────────────────────── */}
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl text-slate-100">SciVerse</h1>
          <p className="text-sm text-slate-500">Learn science by playing it.</p>
        </div>

        <nav className="flex items-center gap-4 text-sm">
          <SoundToggle />
          {user ? (
            <>
              <span className="hidden text-slate-400 sm:inline">🔥 {streak}-day streak</span>
              <Link href="/leaderboard" className="text-slate-300 hover:text-white">
                Leaderboard
              </Link>
              <Link href="/profile" className="text-slate-300 hover:text-white">
                {displayName}
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-full bg-bio px-4 py-1.5 font-medium text-void hover:opacity-90"
            >
              Sign in
            </Link>
          )}
        </nav>
      </header>

      {/* ── Tier banner ─────────────────────────────────────── */}
      {tier === "free" && (
        <div className="mt-8 flex flex-col items-start justify-between gap-3 rounded-xl border border-panel-edge bg-panel px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-sm text-slate-300">
            You&apos;re on the <span className="text-bio">Free</span> plan — Cell Siege levels 1–10.
            Unlock all four games, every level, and AI hints with Pro.
          </p>
          <Link
            href="/pricing"
            className="whitespace-nowrap rounded-full bg-neuro px-4 py-1.5 text-sm font-medium text-void hover:opacity-90"
          >
            Go Pro — $4.99/mo
          </Link>
        </div>
      )}

      {/* ── Four portal cards ───────────────────────────────── */}
      <section className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
        {GAMES.map((game) => (
          <PortalCard key={game.id} game={game} />
        ))}
      </section>

      <footer className="mt-12 flex items-center justify-between text-xs text-slate-600">
        <span>© {new Date().getFullYear()} SciVerse</span>
        <div className="flex gap-4">
          <Link href="/pricing" className="hover:text-slate-400">Pricing</Link>
          <Link href="/school" className="hover:text-slate-400">For schools</Link>
        </div>
      </footer>
    </main>
  );
}
