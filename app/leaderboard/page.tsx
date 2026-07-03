import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function LeaderboardPage() {
  const supabase = createClient();
  const { data: rows } = await supabase
    .from("leaderboard")
    .select("rank, username, display_name, avatar, xp")
    .limit(50);

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/" className="text-sm text-slate-500 hover:text-slate-300">
        ← Back to hub
      </Link>
      <h1 className="mt-6 font-display text-4xl text-slate-100">Global leaderboard</h1>
      <p className="mt-2 text-slate-400">Top explorers across every SciVerse game.</p>

      <ol className="mt-8 divide-y divide-panel-edge overflow-hidden rounded-2xl border border-panel-edge bg-panel">
        {(rows ?? []).map((r) => (
          <li key={r.rank} className="flex items-center gap-4 px-5 py-3">
            <span className="w-8 font-display text-lg text-slate-500">{r.rank}</span>
            <span className="flex-1 text-slate-200">
              {r.display_name ?? r.username ?? "Explorer"}
            </span>
            <span className="font-medium text-bio">{r.xp.toLocaleString()} XP</span>
          </li>
        ))}
        {(!rows || rows.length === 0) && (
          <li className="px-5 py-8 text-center text-sm text-slate-500">
            No scores yet — be the first on the board.
          </li>
        )}
      </ol>
    </main>
  );
}
