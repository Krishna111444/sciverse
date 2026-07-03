"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type Phaser from "phaser";
import { ATOM_LEVELS } from "@/games/atom-dash/content";
import type { Tier } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { HintButton } from "@/components/HintButton";
import { SoundToggle } from "@/components/SoundToggle";
import { sfx } from "@/lib/sfx";

interface Result {
  won: boolean;
  level: number;
  stars: number;
  score: number;
}

export function AtomShell({ tier }: { tier: Tier }) {
  const [level, setLevel] = useState(1);
  const [result, setResult] = useState<Result | null>(null);
  const [saved, setSaved] = useState(false);
  const [nonce, setNonce] = useState(0);

  const mountRef = useRef<HTMLDivElement>(null);
  const total = ATOM_LEVELS.length;

  useEffect(() => {
    sfx.startAmbient("atom");
    return () => sfx.stopAmbient();
  }, []);

  useEffect(() => {
    if (!mountRef.current) return;
    let disposed = false;
    let game: Phaser.Game | null = null;

    (async () => {
      const { launchAtomDash } = await import("@/games/atom-dash/boot");
      if (disposed || !mountRef.current) return;
      setResult(null);
      setSaved(false);
      game = launchAtomDash(mountRef.current, { level, onResult: (r) => setResult(r) });
    })();

    return () => {
      disposed = true;
      game?.destroy(true);
    };
  }, [level, nonce]);

  useEffect(() => {
    if (!result?.won || saved) return;
    setSaved(true);
    (async () => {
      try {
        const supabase = createClient();
        await supabase.rpc("record_result", {
          p_game: "atom-dash",
          p_level: result.level,
          p_stars: result.stars,
          p_score: result.score,
          p_xp: result.score,
        });
        await supabase.rpc("touch_streak");
      } catch {
        /* signed-out play still works */
      }
    })();
  }, [result, saved]);

  const canAdvance = result?.won && level < total;

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_240px]">
      <div>
        <div
          ref={mountRef}
          className="mx-auto aspect-[600/520] w-full max-w-md overflow-hidden rounded-2xl border border-panel-edge bg-void"
        />

        {result && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-panel-edge bg-panel p-4">
            <span className={result.won ? "text-bio" : "text-danger"}>
              {result.won
                ? `Level ${result.level} complete — ${"★".repeat(result.stars)} · +${result.score} XP`
                : `Level ${result.level} failed.`}
            </span>
            <div className="ml-auto flex gap-2">
              <button
                onClick={() => setNonce((n) => n + 1)}
                className="rounded-lg border border-panel-edge px-3 py-1.5 text-sm text-slate-200 hover:bg-panel-edge"
              >
                Retry
              </button>
              {canAdvance && (
                <button
                  onClick={() => setLevel((l) => l + 1)}
                  className="rounded-lg bg-atom px-3 py-1.5 text-sm font-medium text-void hover:opacity-90"
                >
                  Next level →
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <aside className="space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs uppercase tracking-wide text-slate-500">Levels</h3>
          <SoundToggle />
        </div>
        <div>
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => setLevel(n)}
                className={`aspect-square rounded-md text-sm font-medium ${
                  n === level
                    ? "bg-atom text-void"
                    : "border border-panel-edge text-slate-300 hover:border-atom/60"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-panel-edge bg-panel p-4 text-xs text-slate-400">
          <p className="mb-1 font-medium text-slate-300">How to play</p>
          Arrow keys / A–D (or tap left/right) to switch lanes. Catch the atoms the
          molecule needs; dodge the wrong ones — each wrong atom costs stability.
        </div>

        <HintButton tier={tier} game="atom-dash" level={level} />
        <Link href="/" className="block text-center text-sm text-slate-500 hover:text-slate-300">
          ← Back to hub
        </Link>
      </aside>
    </div>
  );
}
