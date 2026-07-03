"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  encodeGenome,
  EVO_LEVELS,
  fitness,
  type Genome,
  meanTrait,
  nextGeneration,
  POP_SIZE,
  randomGenome,
} from "@/games/evolab/content";
import type { Tier } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { HintButton } from "@/components/HintButton";
import { SoundToggle } from "@/components/SoundToggle";
import { HowToPlay } from "@/components/HowToPlay";
import { sfx } from "@/lib/sfx";

export function EvoLab({ tier }: { tier: Tier }) {
  const [levelIndex, setLevelIndex] = useState(0);
  // Start empty; generate the random population on the client only (avoids an
  // SSR/client hydration mismatch from Math.random running on both).
  const [pop, setPop] = useState<Genome[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [generation, setGeneration] = useState(1);
  const [result, setResult] = useState<"win" | "lose" | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPop(makePop());
  }, []);

  useEffect(() => {
    sfx.startAmbient("evo");
    return () => sfx.stopAmbient();
  }, []);

  const level = EVO_LEVELS[levelIndex];
  const mean = pop.length ? meanTrait(pop, level.target) : 0;

  function toggle(i: number) {
    if (result) return;
    sfx.play("click");
    setSelected((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));
  }

  function breedNext() {
    if (selected.length < 2 || result) return;
    sfx.play("breed");
    const parents = selected.map((i) => pop[i]);
    const kids = nextGeneration(parents);
    const gen = generation + 1;
    const newMean = meanTrait(kids, level.target);
    setPop(kids);
    setSelected([]);
    setGeneration(gen);
    if (newMean >= level.threshold) {
      setResult("win");
      sfx.play("win");
    } else if (gen >= level.maxGen) {
      setResult("lose");
      sfx.play("lose");
    }
  }

  function restart(i = levelIndex) {
    setLevelIndex(i);
    setPop(makePop());
    setSelected([]);
    setGeneration(1);
    setResult(null);
    setSaved(false);
    setCopied(false);
  }

  // Save win once.
  useEffect(() => {
    if (result !== "win" || saved) return;
    setSaved(true);
    const stars = generation <= Math.ceil(level.maxGen * 0.6) ? 3 : 2;
    const score = 130 + levelIndex * 30;
    (async () => {
      try {
        const supabase = createClient();
        await supabase.rpc("record_result", {
          p_game: "evolab",
          p_level: levelIndex + 1,
          p_stars: stars,
          p_score: score,
          p_xp: score,
        });
        await supabase.rpc("touch_streak");
      } catch {
        /* signed-out play still works */
      }
    })();
  }, [result, saved, generation, level.maxGen, levelIndex]);

  function shareCreature() {
    const best = [...pop].sort((a, b) => b[level.target] - a[level.target])[0];
    const url = `${window.location.origin}/evolab?dna=${encodeGenome(best)}`;
    navigator.clipboard?.writeText(url).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      () => setCopied(false)
    );
  }

  const canAdvance = result === "win" && levelIndex < EVO_LEVELS.length - 1;

  // All hooks are above this line, so the early return is safe.
  if (pop.length === 0) {
    return <div className="py-20 text-center text-sm text-slate-500">Seeding population…</div>;
  }

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_240px]">
      <div className="min-w-0">
        <div className="mb-3 rounded-xl border border-panel-edge bg-panel px-4 py-3">
          <p className="font-display text-lg text-evo">
            {level.name} — {level.habitat}
          </p>
          <p className="mt-1 text-sm text-slate-400">{level.brief}</p>
        </div>

        {/* Progress toward the target trait */}
        <div className="mb-3 rounded-xl border border-panel-edge bg-panel px-4 py-3">
          <div className="flex items-center justify-between text-sm">
            <span className="capitalize text-slate-300">
              Population {level.target}: {mean.toFixed(0)} / {level.threshold}
            </span>
            <span className="text-slate-500">
              Generation {generation} / {level.maxGen}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-void">
            <div
              className="h-full bg-evo transition-all"
              style={{ width: `${Math.min(100, (mean / level.threshold) * 100)}%` }}
            />
          </div>
        </div>

        {/* Creatures */}
        <div
          className="grid grid-cols-4 gap-3 rounded-xl p-3"
          style={{ background: `linear-gradient(160deg, ${level.bg}33, #0e1526)` }}
        >
          {pop.map((g, i) => (
            <CreatureCard
              key={i}
              genome={g}
              level={level}
              selected={selected.includes(i)}
              onClick={() => toggle(i)}
            />
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="text-sm text-slate-400">
            Selected parents: {selected.length}{" "}
            {selected.length < 2 && <span className="text-slate-600">(pick at least 2)</span>}
          </span>
          <div className="ml-auto flex gap-2">
            <button
              onClick={() => restart()}
              className="rounded-lg border border-panel-edge px-3 py-1.5 text-sm text-slate-200 hover:bg-panel-edge"
            >
              Reset
            </button>
            <button
              onClick={breedNext}
              disabled={selected.length < 2 || !!result}
              className="rounded-lg bg-evo px-4 py-1.5 text-sm font-medium text-void hover:opacity-90 disabled:opacity-40"
            >
              🧬 Breed next generation
            </button>
          </div>
        </div>

        {result && (
          <div
            className={`mt-3 flex flex-wrap items-center gap-3 rounded-xl border bg-panel p-4 ${
              result === "win" ? "border-evo/50" : "border-danger/50"
            }`}
          >
            <span className={result === "win" ? "text-evo" : "text-danger"}>
              {result === "win"
                ? `Adapted in ${generation} generations! ${generation <= Math.ceil(level.maxGen * 0.6) ? "★★★" : "★★☆"}`
                : `Extinct — ${level.maxGen} generations passed without adapting. Select the strongest each time.`}
            </span>
            <div className="ml-auto flex gap-2">
              {result === "win" && (
                <button
                  onClick={shareCreature}
                  className="rounded-lg border border-evo/60 px-3 py-1.5 text-sm text-evo hover:bg-evo/10"
                >
                  {copied ? "Link copied!" : "Share creature"}
                </button>
              )}
              {result === "lose" && (
                <button
                  onClick={() => restart()}
                  className="rounded-lg border border-panel-edge px-3 py-1.5 text-sm text-slate-200 hover:bg-panel-edge"
                >
                  Try again
                </button>
              )}
              {canAdvance && (
                <button
                  onClick={() => restart(levelIndex + 1)}
                  className="rounded-lg bg-bio px-3 py-1.5 text-sm font-medium text-void hover:opacity-90"
                >
                  Next habitat →
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <aside className="space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs uppercase tracking-wide text-slate-500">Habitats</h3>
          <SoundToggle />
        </div>
        <div>
          <div className="grid grid-cols-3 gap-2">
            {EVO_LEVELS.map((lv, i) => (
              <button
                key={lv.name}
                onClick={() => restart(i)}
                className={`aspect-square rounded-md text-sm font-medium ${
                  i === levelIndex
                    ? "bg-evo text-void"
                    : "border border-panel-edge text-slate-300 hover:border-evo/60"
                }`}
                title={lv.name}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>

        <HowToPlay
          id="evolab"
          title="EvoLab"
          accent="evo"
          objective="Evolve the population until the target trait reaches its goal, before you run out of generations."
          controls={[
            { keys: "Tap", action: "Tap the creatures best suited to the habitat (pick at least 2 parents)" },
            { keys: "🧬 Breed", action: "Breed them — offspring inherit blended genes plus mutation" },
            { keys: "Repeat", action: "Keep selecting the strongest until the trait bar fills" },
          ]}
        />

        <HintButton tier={tier} game="evolab" level={levelIndex + 1} />
        <Link href="/" className="block text-center text-sm text-slate-500 hover:text-slate-300">
          ← Back to hub
        </Link>
      </aside>
    </div>
  );
}

function makePop(): Genome[] {
  return Array.from({ length: POP_SIZE }, randomGenome);
}

// ── One creature, drawn procedurally from its genome ────────
function CreatureCard({
  genome,
  level,
  selected,
  onClick,
}: {
  genome: Genome;
  level: (typeof EVO_LEVELS)[number];
  selected: boolean;
  onClick: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fit = fitness(genome, level);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    drawCreature(ctx, genome, level.bg);
  }, [genome, level.bg]);

  return (
    <button
      onClick={onClick}
      className={`overflow-hidden rounded-lg border-2 bg-panel text-left transition ${
        selected ? "border-evo" : "border-panel-edge hover:border-slate-600"
      }`}
    >
      <canvas ref={ref} width={120} height={80} className="w-full" />
      <div className="px-2 py-1.5">
        <div className="mb-1 h-1.5 overflow-hidden rounded-full bg-void">
          <div className="h-full bg-evo" style={{ width: `${fit}%` }} />
        </div>
        <p className="text-[10px] text-slate-400 capitalize">
          {level.target} {Math.round(genome[level.target])}
        </p>
      </div>
    </button>
  );
}

function drawCreature(ctx: CanvasRenderingContext2D, g: Genome, bg: string) {
  ctx.clearRect(0, 0, 120, 80);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 120, 80);

  const cx = 60;
  const cy = 42;
  const rw = 16 + g.size * 0.22; // body half-width
  const rh = 12 + g.size * 0.14;

  // camouflage: blend body color toward the background
  const base = { r: 0xf5, g: 0x9e, b: 0x0b }; // warm amber
  const bgc = hexToRgb(bg);
  const t = g.camouflage / 100;
  const bodyCol = `rgb(${lerp(base.r, bgc.r, t)},${lerp(base.g, bgc.g, t)},${lerp(base.b, bgc.b, t)})`;

  // legs (length from speed)
  const legLen = 4 + g.speed * 0.12;
  ctx.strokeStyle = bodyCol;
  ctx.lineWidth = 2;
  for (const dx of [-rw * 0.6, -rw * 0.2, rw * 0.2, rw * 0.6]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy + rh * 0.5);
    ctx.lineTo(cx + dx, cy + rh * 0.5 + legLen);
    ctx.stroke();
  }

  // insulation: fuzzy fur halo
  if (g.insulation > 40) {
    ctx.strokeStyle = `rgba(226,232,240,${(g.insulation - 40) / 120})`;
    ctx.lineWidth = 2 + g.insulation / 25;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw + 3, rh + 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // body
  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
  ctx.fill();

  // toxicity: spikes
  const spikes = Math.floor(g.toxicity / 22);
  if (spikes > 0) {
    ctx.fillStyle = "#a3e635";
    for (let i = 0; i < spikes; i++) {
      const a = (i / spikes) * Math.PI * 2;
      const bx = cx + Math.cos(a) * rw;
      const by = cy + Math.sin(a) * rh;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a) * 6, by + Math.sin(a) * 6);
      ctx.lineTo(bx + Math.cos(a + 0.3) * 2, by + Math.sin(a + 0.3) * 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  // eyes
  ctx.fillStyle = "#0b1120";
  ctx.beginPath();
  ctx.arc(cx + rw * 0.4, cy - rh * 0.2, 2, 0, Math.PI * 2);
  ctx.arc(cx + rw * 0.4, cy + rh * 0.2, 2, 0, Math.PI * 2);
  ctx.fill();
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function lerp(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * t);
}
