"use client";

import { useState } from "react";
import Link from "next/link";
import type { GameId, Tier } from "@/lib/types";
import { canUseHints } from "@/lib/gating";

// Calls the server-side /api/hint route (which wraps Claude Haiku).
export function HintButton({
  tier,
  game,
  level,
}: {
  tier: Tier;
  game: GameId;
  level: number;
}) {
  const [hint, setHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const allowed = canUseHints(tier);

  async function ask() {
    setLoading(true);
    setHint(null);
    const res = await fetch("/api/hint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        game,
        level,
        situation: "Player tapped the hint button and wants a nudge for this wave.",
      }),
    });
    const data = await res.json();
    setLoading(false);
    setHint(res.ok ? data.hint : data.error ?? "Hint unavailable.");
  }

  if (!allowed) {
    return (
      <div className="rounded-xl border border-panel-edge bg-panel p-4">
        <p className="text-sm text-slate-400">
          Stuck? AI science hints come with Pro.
        </p>
        <Link
          href="/pricing"
          className="mt-2 inline-block text-sm font-medium text-neuro hover:underline"
        >
          Unlock hints →
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-panel-edge bg-panel p-4">
      <button
        onClick={ask}
        disabled={loading}
        className="w-full rounded-lg bg-neuro/90 py-2 text-sm font-medium text-void hover:bg-neuro disabled:opacity-50"
      >
        {loading ? "Thinking…" : "💡 Ask for a hint"}
      </button>
      {hint && <p className="mt-3 text-sm text-slate-300">{hint}</p>}
    </div>
  );
}
