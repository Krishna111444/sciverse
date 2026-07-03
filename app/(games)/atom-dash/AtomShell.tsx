"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type Phaser from "phaser";
import { ATOM_LEVELS } from "@/games/atom-dash/content";
import type { Tier } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { HintButton } from "@/components/HintButton";
import { SoundToggle } from "@/components/SoundToggle";
import { HowToPlay } from "@/components/HowToPlay";
import { sfx } from "@/lib/sfx";
import type { AtomDashScene } from "@/games/atom-dash/AtomDashScene";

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
  const gameRef = useRef<Phaser.Game | null>(null);
  const total = ATOM_LEVELS.length;

  function steer(dir: number) {
    const scene = gameRef.current?.scene.getScene("AtomDash") as AtomDashScene | null;
    scene?.steer(dir);
  }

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
      gameRef.current = game;
    })();

    return () => {
      disposed = true;
      game?.destroy(true);
      gameRef.current = null;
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
      <div className="min-w-0">
        <div
          ref={mountRef}
          className="mx-auto aspect-[600/520] w-full max-w-md touch-none overflow-hidden rounded-2xl border border-panel-edge bg-void"
        />

        {/* On-screen lane controls — essential on phones (no keyboard) */}
        <div className="mx-auto mt-3 flex w-full max-w-md gap-3">
          <button
            onClick={() => steer(-1)}
            aria-label="Move left"
            className="flex-1 rounded-xl border border-panel-edge bg-panel py-3 text-xl text-atom active:bg-panel-edge"
          >
            ◀
          </button>
          <button
            onClick={() => steer(1)}
            aria-label="Move right"
            className="flex-1 rounded-xl border border-panel-edge bg-panel py-3 text-xl text-atom active:bg-panel-edge"
          >
            ▶
          </button>
        </div>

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

        <HowToPlay
          id="atom-dash"
          title="Atom Dash"
          accent="atom"
          objective="Build the target molecule shown at the top by catching the right atoms in the right amounts — before your stability (♥) runs out."
          controls={[
            { keys: "◀ ▶", action: "Tap the on-screen buttons below the board to change lane" },
            { keys: "← →", action: "Or use arrow keys / A and D on a keyboard" },
            { keys: "Tap board", action: "Tapping the left or right half also switches lanes" },
            { keys: "Avoid", action: "Wrong atoms cost stability — dodge them" },
          ]}
        />

        <HintButton tier={tier} game="atom-dash" level={level} />
        <Link href="/" className="block text-center text-sm text-slate-500 hover:text-slate-300">
          ← Back to hub
        </Link>
      </aside>
    </div>
  );
}
