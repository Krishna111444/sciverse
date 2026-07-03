"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BOARD_H,
  BOARD_W,
  type Edge,
  isSolved,
  type Neuron,
  NEURO_LEVELS,
  propagate,
  signOf,
} from "@/games/neuro-quest/content";
import type { Tier } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { HintButton } from "@/components/HintButton";
import { SoundToggle } from "@/components/SoundToggle";
import { HowToPlay } from "@/components/HowToPlay";
import { sfx } from "@/lib/sfx";

const R = 22; // neuron radius

const KIND_COLOR: Record<Neuron["kind"], string> = {
  source: "#34d399",
  inter: "#818cf8",
  target: "#fbbf24",
  avoid: "#f87171",
  inhibitory: "#a78bfa",
};

export function NeuroBoard({ tier }: { tier: Tier }) {
  const [levelIndex, setLevelIndex] = useState(0);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [active, setActive] = useState<Set<string> | null>(null);
  const [result, setResult] = useState<"win" | "lose" | null>(null);
  const [saved, setSaved] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ from: string; x: number; y: number } | null>(null);
  const rafRef = useRef<number>(0);
  const pulseRef = useRef<{ active: Set<string>; t: number } | null>(null);

  const level = NEURO_LEVELS[levelIndex];
  const byId = useCallback((id: string) => level.neurons.find((n) => n.id === id)!, [level]);

  // ── Drawing ───────────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, BOARD_W, BOARD_H);
    ctx.fillStyle = "#070b14";
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);

    const allEdges = [
      ...level.preset.map((e) => ({ ...e, preset: true })),
      ...edges.map((e) => ({ ...e, preset: false })),
    ];
    for (const e of allEdges) {
      const a = byId(e.from);
      const b = byId(e.to);
      const inhibitory = signOf(a.kind) < 0;
      drawConnector(ctx, a, b, {
        color: e.preset ? "#334155" : inhibitory ? "#a78bfa" : "#34d399",
        inhibitory,
        lit: !!active?.has(e.from),
      });
    }

    // rubber-band while dragging
    const drag = dragRef.current;
    if (drag) {
      const a = byId(drag.from);
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(drag.x, drag.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // firing pulses travelling along active edges
    const pulse = pulseRef.current;
    if (pulse) {
      for (const e of allEdges) {
        if (!pulse.active.has(e.from)) continue;
        const a = byId(e.from);
        const b = byId(e.to);
        const px = a.x + (b.x - a.x) * pulse.t;
        const py = a.y + (b.y - a.y) * pulse.t;
        ctx.fillStyle = signOf(a.kind) < 0 ? "#a78bfa" : "#fde68a";
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const n of level.neurons) drawNeuron(ctx, n, !!active?.has(n.id) || !!pulse?.active.has(n.id));
  }, [level, edges, active, byId]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    sfx.startAmbient("neuro");
    return () => {
      sfx.stopAmbient();
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // ── Pointer → logical coordinate mapping ──────────────────
  function toLocal(e: React.PointerEvent): { x: number; y: number } {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * BOARD_W,
      y: ((e.clientY - rect.top) / rect.height) * BOARD_H,
    };
  }
  function neuronAt(x: number, y: number): Neuron | null {
    for (const n of level.neurons) if (Math.hypot(n.x - x, n.y - y) <= R + 4) return n;
    return null;
  }
  function playerEdgeAt(x: number, y: number): number {
    for (let i = 0; i < edges.length; i++) {
      const a = byId(edges[i].from);
      const b = byId(edges[i].to);
      if (distToSegment(x, y, a.x, a.y, b.x, b.y) < 7) return i;
    }
    return -1;
  }

  function onPointerDown(e: React.PointerEvent) {
    if (result) return;
    const { x, y } = toLocal(e);
    const n = neuronAt(x, y);
    if (n) {
      // Can't start a wire from a goal neuron's output.
      if (n.kind === "target" || n.kind === "avoid") return;
      dragRef.current = { from: n.id, x, y };
      canvasRef.current!.setPointerCapture(e.pointerId);
      return;
    }
    // Click on a player edge deletes it.
    const ei = playerEdgeAt(x, y);
    if (ei >= 0) {
      setEdges((prev) => prev.filter((_, i) => i !== ei));
      setActive(null);
    }
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!dragRef.current) return;
    const { x, y } = toLocal(e);
    dragRef.current = { ...dragRef.current, x, y };
    draw();
  }
  function onPointerUp(e: React.PointerEvent) {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    const { x, y } = toLocal(e);
    const target = neuronAt(x, y);
    draw();
    if (!target || target.id === drag.from) return;
    // Can't wire into an auto-active neuron.
    if (target.kind === "source" || target.kind === "inhibitory") return;
    // No duplicates, respect the budget.
    if (edges.some((ed) => ed.from === drag.from && ed.to === target.id)) return;
    if (edges.length >= level.budget) return;
    sfx.play("wire");
    setEdges((prev) => [...prev, { from: drag.from, to: target.id }]);
    setActive(null);
  }

  // ── Fire — animate the signal travelling before revealing the result ──
  function fire() {
    if (pulseRef.current) return;
    const set = propagate(level, edges);
    sfx.play("fire");
    const start = performance.now();
    const DUR = 650;
    const step = () => {
      const t = Math.min(1, (performance.now() - start) / DUR);
      pulseRef.current = { active: set, t };
      draw();
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        pulseRef.current = null;
        setActive(set);
        const won = isSolved(level, set);
        setResult(won ? "win" : "lose");
        sfx.play(won ? "win" : "lose");
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }
  function reset() {
    setEdges([]);
    setActive(null);
    setResult(null);
  }
  function goToLevel(i: number) {
    setLevelIndex(i);
    setEdges([]);
    setActive(null);
    setResult(null);
    setSaved(false);
  }

  // Save the win once.
  useEffect(() => {
    if (result !== "win" || saved) return;
    setSaved(true);
    const stars = edges.length <= level.optimal ? 3 : 2;
    const score = 120 + levelIndex * 30;
    (async () => {
      try {
        const supabase = createClient();
        await supabase.rpc("record_result", {
          p_game: "neuro-quest",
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
  }, [result, saved, edges.length, level.optimal, levelIndex]);

  const canAdvance = result === "win" && levelIndex < NEURO_LEVELS.length - 1;

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_240px]">
      <div className="min-w-0">
        <div className="mb-3 rounded-xl border border-panel-edge bg-panel px-4 py-3">
          <p className="font-display text-lg text-neuro">
            Chapter {levelIndex + 1}: {level.name}
          </p>
          <p className="mt-1 text-sm text-slate-400">{level.concept}</p>
        </div>

        <canvas
          ref={canvasRef}
          width={BOARD_W}
          height={BOARD_H}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          className="aspect-[640/440] w-full touch-none rounded-2xl border border-panel-edge"
        />

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="text-sm text-slate-400">
            Axons: {edges.length} / {level.budget}
          </span>
          <div className="ml-auto flex gap-2">
            <button
              onClick={reset}
              className="rounded-lg border border-panel-edge px-3 py-1.5 text-sm text-slate-200 hover:bg-panel-edge"
            >
              Reset
            </button>
            <button
              onClick={fire}
              disabled={result === "win"}
              className="rounded-lg bg-neuro px-4 py-1.5 text-sm font-medium text-void hover:opacity-90 disabled:opacity-50"
            >
              ⚡ Fire
            </button>
          </div>
        </div>

        {result && (
          <div
            className={`mt-3 flex flex-wrap items-center gap-3 rounded-xl border bg-panel p-4 ${
              result === "win" ? "border-bio/50" : "border-danger/50"
            }`}
          >
            <span className={result === "win" ? "text-bio" : "text-danger"}>
              {result === "win"
                ? `Circuit solved! ${edges.length <= level.optimal ? "★★★" : "★★☆"}`
                : "Not quite — the target didn't fire (or the decoy did). Rewire and try again."}
            </span>
            <div className="ml-auto flex gap-2">
              {result === "lose" && (
                <button
                  onClick={() => setResult(null)}
                  className="rounded-lg border border-panel-edge px-3 py-1.5 text-sm text-slate-200 hover:bg-panel-edge"
                >
                  Keep trying
                </button>
              )}
              {canAdvance && (
                <button
                  onClick={() => goToLevel(levelIndex + 1)}
                  className="rounded-lg bg-bio px-3 py-1.5 text-sm font-medium text-void hover:opacity-90"
                >
                  Next chapter →
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <aside className="space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs uppercase tracking-wide text-slate-500">Chapters</h3>
          <SoundToggle />
        </div>
        <div>
          <div className="grid grid-cols-3 gap-2">
            {NEURO_LEVELS.map((lv, i) => (
              <button
                key={lv.name}
                onClick={() => goToLevel(i)}
                className={`aspect-square rounded-md text-sm font-medium ${
                  i === levelIndex
                    ? "bg-neuro text-void"
                    : "border border-panel-edge text-slate-300 hover:border-neuro/60"
                }`}
                title={lv.name}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>

        <HowToPlay
          id="neuro-quest"
          title="NeuroQuest"
          accent="neuro"
          objective="Wire the neurons so the signal reaches every target neuron — and never lights up a decoy."
          controls={[
            { keys: "Drag", action: "Drag from one neuron to another to wire an axon" },
            { keys: "Tap", action: "Tap an existing wire to remove it" },
            { keys: "⚡ Fire", action: "Send the signal and watch it propagate" },
          ]}
        />

        <div className="rounded-xl border border-panel-edge bg-panel p-4 text-xs text-slate-400">
          <p className="mb-1 font-medium text-slate-300">Legend</p>
          <Legend color={KIND_COLOR.source} label="Sensory (always on)" />
          <Legend color={KIND_COLOR.inhibitory} label="Inhibitory (−1)" />
          <Legend color={KIND_COLOR.target} label="Target — must fire" ring />
          <Legend color={KIND_COLOR.avoid} label="Decoy — keep off" ring />
        </div>

        <HintButton tier={tier} game="neuro-quest" level={levelIndex + 1} />
        <Link href="/" className="block text-center text-sm text-slate-500 hover:text-slate-300">
          ← Back to hub
        </Link>
      </aside>
    </div>
  );
}

function Legend({ color, label, ring }: { color: string; label: string; ring?: boolean }) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      <span
        className="inline-block h-3 w-3 rounded-full"
        style={ring ? { border: `2px solid ${color}` } : { background: color }}
      />
      {label}
    </div>
  );
}

// ── Canvas primitives ───────────────────────────────────────
function drawNeuron(ctx: CanvasRenderingContext2D, n: Neuron, activeOn: boolean) {
  const color = KIND_COLOR[n.kind];
  const ring = n.kind === "target" || n.kind === "avoid";

  if (activeOn) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
  }
  ctx.beginPath();
  ctx.arc(n.x, n.y, R, 0, Math.PI * 2);
  if (ring) {
    ctx.fillStyle = activeOn ? "#1a2336" : "#0e1526";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.stroke();
  } else {
    ctx.fillStyle = activeOn ? color : shade(color, -0.15);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  ctx.fillStyle = ring ? color : "#070b14";
  ctx.font = "bold 12px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(n.id, n.x, n.y);
}

function drawConnector(
  ctx: CanvasRenderingContext2D,
  a: Neuron,
  b: Neuron,
  o: { color: string; inhibitory: boolean; lit: boolean }
) {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const sx = a.x + Math.cos(ang) * R;
  const sy = a.y + Math.sin(ang) * R;
  const ex = b.x - Math.cos(ang) * (R + 4);
  const ey = b.y - Math.sin(ang) * (R + 4);

  ctx.strokeStyle = o.color;
  ctx.lineWidth = o.lit ? 4 : 2.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  ctx.fillStyle = o.color;
  if (o.inhibitory) {
    // terminal bar (⊣) for inhibition
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(ang);
    ctx.fillRect(-1.5, -7, 3, 14);
    ctx.restore();
  } else {
    // arrowhead for excitation
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - Math.cos(ang - 0.4) * 10, ey - Math.sin(ang - 0.4) * 10);
    ctx.lineTo(ex - Math.cos(ang + 0.4) * 10, ey - Math.sin(ang + 0.4) * 10);
    ctx.closePath();
    ctx.fill();
  }
}

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt * 255));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt * 255));
  const b = Math.max(0, Math.min(255, (n & 255) + amt * 255));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
