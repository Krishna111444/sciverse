"use client";

import { useEffect, useState } from "react";

interface Control {
  keys: string;
  action: string;
}

const ACCENT: Record<string, { text: string; border: string; btn: string }> = {
  bio: { text: "text-bio", border: "border-bio/60", btn: "bg-bio" },
  neuro: { text: "text-neuro", border: "border-neuro/60", btn: "bg-neuro" },
  evo: { text: "text-evo", border: "border-evo/60", btn: "bg-evo" },
  atom: { text: "text-atom", border: "border-atom/60", btn: "bg-atom" },
};

// A dismissible "how to play" card. Auto-opens the first time a player opens
// each game (tracked in localStorage), and can be reopened from the button.
export function HowToPlay({
  id,
  title,
  accent,
  objective,
  controls,
}: {
  id: string;
  title: string;
  accent: string;
  objective: string;
  controls: Control[];
}) {
  const [open, setOpen] = useState(false);
  const a = ACCENT[accent] ?? ACCENT.bio;

  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(`howto-${id}`) === "1";
    } catch {
      /* ignore */
    }
    if (!seen) setOpen(true);
  }, [id]);

  function close() {
    try {
      localStorage.setItem(`howto-${id}`, "1");
    } catch {
      /* ignore */
    }
    setOpen(false);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="w-full rounded-xl border border-panel-edge bg-panel px-4 py-2 text-left text-sm text-slate-300 hover:bg-panel-edge"
      >
        <span className={a.text}>?</span> How to play
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className={`max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl border ${a.border} bg-panel p-6`}>
            <h2 className={`font-display text-2xl ${a.text}`}>{title}</h2>
            <p className="mt-1 text-xs uppercase tracking-wide text-slate-500">How to play</p>

            <div className="mt-4">
              <p className="text-sm font-medium text-slate-300">Goal</p>
              <p className="mt-1 text-sm text-slate-400">{objective}</p>
            </div>

            <div className="mt-4">
              <p className="text-sm font-medium text-slate-300">Controls</p>
              <ul className="mt-2 space-y-2">
                {controls.map((c) => (
                  <li key={c.action} className="flex items-start gap-3 text-sm">
                    <span className={`shrink-0 rounded-md border ${a.border} px-2 py-0.5 text-xs ${a.text}`}>
                      {c.keys}
                    </span>
                    <span className="text-slate-400">{c.action}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={close}
              className={`mt-6 w-full rounded-lg ${a.btn} py-2.5 font-medium text-void hover:opacity-90`}
            >
              Got it — let&apos;s play
            </button>
          </div>
        </div>
      )}
    </>
  );
}
