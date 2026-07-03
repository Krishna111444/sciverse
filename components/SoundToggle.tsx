"use client";

import { useEffect, useState } from "react";
import { sfx } from "@/lib/sfx";

// Small speaker button that mutes/unmutes the global audio engine.
export function SoundToggle({ className = "" }: { className?: string }) {
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setMuted(sfx.isMuted);
  }, []);

  return (
    <button
      onClick={() => setMuted(sfx.toggleMute())}
      title={muted ? "Unmute" : "Mute"}
      aria-label={muted ? "Unmute" : "Mute"}
      className={`rounded-lg border border-panel-edge px-2.5 py-1.5 text-sm text-slate-300 hover:bg-panel-edge ${className}`}
    >
      {muted ? "🔇" : "🔊"}
    </button>
  );
}
