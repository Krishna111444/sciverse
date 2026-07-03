import Link from "next/link";
import type { GameMeta } from "@/lib/types";
import { GameIcon } from "@/components/GameIcon";

const ACCENT: Record<string, { text: string; ring: string; glow: string }> = {
  bio: { text: "text-bio", ring: "hover:border-bio/60", glow: "group-hover:shadow-[0_0_40px_-8px_rgba(52,211,153,0.4)]" },
  neuro: { text: "text-neuro", ring: "hover:border-neuro/60", glow: "group-hover:shadow-[0_0_40px_-8px_rgba(129,140,248,0.4)]" },
  evo: { text: "text-evo", ring: "hover:border-evo/60", glow: "group-hover:shadow-[0_0_40px_-8px_rgba(251,191,36,0.4)]" },
  atom: { text: "text-atom", ring: "hover:border-atom/60", glow: "group-hover:shadow-[0_0_40px_-8px_rgba(244,114,182,0.4)]" },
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
      className={`card-glow relative flex h-full flex-col overflow-hidden rounded-2xl border border-panel-edge bg-panel p-6 transition-shadow ${
        playable ? `${a.ring} ${a.glow}` : "opacity-60"
      }`}
    >
      <div className="mb-4 flex items-start justify-between">
        <GameIcon game={game.id} accent={game.accent} />
        <span className="rounded-full border border-panel-edge px-2 py-0.5 text-[11px] text-slate-400">
          {BADGE[game.status]}
        </span>
      </div>

      <span className={`text-[11px] uppercase tracking-widest ${a.text}`}>{game.subject}</span>
      <h2 className={`mt-1 font-display text-2xl ${a.text}`}>{game.title}</h2>
      <p className="mt-2 flex-1 text-sm text-slate-400">{game.tagline}</p>

      {game.totalLevels > 0 && (
        <p className="mt-4 text-xs text-slate-500">
          {game.totalLevels} levels
          {game.freeLevels > 0 && ` · ${game.freeLevels} free`}
        </p>
      )}

      <span className={`mt-3 text-sm font-medium ${playable ? a.text : "text-slate-600"}`}>
        {playable ? "Enter →" : "In the lab"}
      </span>
    </div>
  );

  if (!playable) return inner;
  return (
    <Link href={`/${game.id}`} className="group block h-full">
      {inner}
    </Link>
  );
}
