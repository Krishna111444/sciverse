import Link from "next/link";
import type { GameMeta } from "@/lib/types";

const ACCENT: Record<string, { text: string; ring: string; dot: string }> = {
  bio: { text: "text-bio", ring: "hover:border-bio/60", dot: "bg-bio" },
  neuro: { text: "text-neuro", ring: "hover:border-neuro/60", dot: "bg-neuro" },
  evo: { text: "text-evo", ring: "hover:border-evo/60", dot: "bg-evo" },
  atom: { text: "text-atom", ring: "hover:border-atom/60", dot: "bg-atom" },
};

const BADGE: Record<GameMeta["status"], string> = {
  live: "Free to play",
  pro: "Pro",
  "coming-soon": "Coming soon",
};

export function PortalCard({ game }: { game: GameMeta }) {
  const a = ACCENT[game.accent];
  const playable = game.status !== "coming-soon";

  const inner = (
    <div
      className={`card-glow relative flex h-full flex-col rounded-2xl border border-panel-edge bg-panel p-6 ${
        playable ? a.ring : "opacity-60"
      }`}
    >
      <div className="mb-4 flex items-center justify-between">
        <span className={`flex items-center gap-2 text-xs uppercase tracking-widest ${a.text}`}>
          <span className={`h-2 w-2 rounded-full ${a.dot}`} />
          {game.subject}
        </span>
        <span className="rounded-full border border-panel-edge px-2 py-0.5 text-[11px] text-slate-400">
          {BADGE[game.status]}
        </span>
      </div>

      <h2 className={`font-display text-2xl ${a.text}`}>{game.title}</h2>
      <p className="mt-2 flex-1 text-sm text-slate-400">{game.tagline}</p>

      {game.totalLevels > 0 && (
        <p className="mt-4 text-xs text-slate-500">
          {game.totalLevels} levels
          {game.freeLevels > 0 && ` · ${game.freeLevels} free`}
        </p>
      )}

      <span className={`mt-4 text-sm font-medium ${playable ? a.text : "text-slate-600"}`}>
        {playable ? "Enter →" : "In the lab"}
      </span>
    </div>
  );

  if (!playable) return inner;
  return (
    <Link href={`/${game.id}`} className="block h-full">
      {inner}
    </Link>
  );
}
