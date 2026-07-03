"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type Phaser from "phaser";
import type { Tier } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { HintButton } from "@/components/HintButton";
import { SoundToggle } from "@/components/SoundToggle";
import { HowToPlay } from "@/components/HowToPlay";
import { sfx } from "@/lib/sfx";

interface Result {
  won: boolean;
  level: number;
  stars: number;
  score: number;
}

export function GameShell({
  tier,
  maxLevel,
  totalLevels,
}: {
  tier: Tier;
  maxLevel: number;
  totalLevels: number;
}) {
  const [level, setLevel] = useState(1);
  const [result, setResult] = useState<Result | null>(null);
  const [saved, setSaved] = useState(false);
  const [nonce, setNonce] = useState(0); // bump to restart the same level

  const mountRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const locked = level > maxLevel;

  // Ambient soundtrack for the whole session.
  useEffect(() => {
    sfx.startAmbient("bio");
    return () => sfx.stopAmbient();
  }, []);

  // Boot / tear down Phaser when the level (or restart nonce) changes.
  useEffect(() => {
    if (locked || !mountRef.current) return;
    let disposed = false;
    let game: Phaser.Game | null = null;

    (async () => {
      const { launchCellSiege } = await import("@/games/cell-siege/boot");
      if (disposed || !mountRef.current) return;
      setResult(null);
      setSaved(false);
      game = launchCellSiege(mountRef.current, {
        level,
        onResult: (r) => setResult(r),
      });
      gameRef.current = game;
    })();

    return () => {
      disposed = true;
      game?.destroy(true);
      gameRef.current = null;
    };
  }, [level, nonce, locked]);

  // Persist progress + XP once, when a win is reported.
  useEffect(() => {
    if (!result || !result.won || saved) return;
    setSaved(true);
    (async () => {
      try {
        const supabase = createClient();
        await supabase.rpc("record_result", {
          p_game: "cell-siege",
          p_level: result.level,
          p_stars: result.stars,
          p_score: result.score,
          p_xp: result.score,
        });
        await supabase.rpc("touch_streak");
      } catch {
        // Signed-out or offline play still works; we just don't persist.
      }
    })();
  }, [result, saved]);

  const canAdvance = result?.won && level < totalLevels && level + 1 <= maxLevel;

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_240px]">
      {/* ── Game board ──────────────────────────────────── */}
      <div className="min-w-0">
        <div
          ref={mountRef}
          className="aspect-[616/530] w-full touch-none overflow-hidden rounded-2xl border border-panel-edge bg-void"
        />

        {locked && (
          <div className="mt-4 rounded-xl border border-neuro/50 bg-panel p-4 text-center">
            <p className="text-sm text-slate-300">Level {level} is a Pro level.</p>
            <Link
              href="/pricing"
              className="mt-2 inline-block rounded-lg bg-neuro px-4 py-1.5 text-sm font-medium text-void hover:opacity-90"
            >
              Unlock all {totalLevels} levels
            </Link>
          </div>
        )}

        {/* Result controls (rendered in React so they own navigation) */}
        {result && !locked && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-panel-edge bg-panel p-4">
            <span className={result.won ? "text-bio" : "text-danger"}>
              {result.won
                ? `Cleared level ${result.level} — ${"★".repeat(result.stars)} · +${result.score} XP`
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
                  className="rounded-lg bg-bio px-3 py-1.5 text-sm font-medium text-void hover:opacity-90"
                >
                  Next level →
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Sidebar: level select + hints ───────────────── */}
      <aside className="space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs uppercase tracking-wide text-slate-500">Levels</h3>
          <SoundToggle />
        </div>
        <div>
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: totalLevels }, (_, i) => i + 1).map((n) => {
              const isLocked = n > maxLevel;
              return (
                <button
                  key={n}
                  onClick={() => !isLocked && setLevel(n)}
                  className={`aspect-square rounded-md text-sm font-medium ${
                    n === level
                      ? "bg-bio text-void"
                      : isLocked
                        ? "border border-panel-edge text-slate-600"
                        : "border border-panel-edge text-slate-300 hover:border-bio/60"
                  }`}
                  title={isLocked ? "Pro level" : `Level ${n}`}
                >
                  {isLocked ? "🔒" : n}
                </button>
              );
            })}
          </div>
        </div>

        <HowToPlay
          id="cell-siege"
          title="Cell Siege"
          accent="bio"
          objective="Defend your ORGAN. Place immune cells along the path and survive every wave of pathogens before they reach the end."
          controls={[
            { keys: "Tap", action: "Select a defender from the bar under the board (each costs ATP)" },
            { keys: "Tap", action: "Then tap a tile beside the path to place it" },
            { keys: "▶ Start Wave", action: "Begin the assault — cells fire automatically" },
            { keys: "💡 Hint", action: "Ask the AI tutor if you're stuck (Pro)" },
          ]}
        />

        <HintButton tier={tier} game="cell-siege" level={level} />
      </aside>
    </div>
  );
}
