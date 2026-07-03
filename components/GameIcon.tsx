import type { GameId } from "@/lib/types";

// Procedural SVG emblems — one per game, themed to its accent color.
const HEX: Record<string, string> = {
  bio: "#34D399",
  neuro: "#818CF8",
  evo: "#FBBF24",
  atom: "#F472B6",
};

export function GameIcon({ game, accent, size = 44 }: { game: GameId; accent: string; size?: number }) {
  const c = HEX[accent] ?? "#94a3b8";
  const common = { width: size, height: size, viewBox: "0 0 48 48", fill: "none" as const };

  if (game === "cell-siege") {
    // Immune cell: membrane ring with engulfed particles
    return (
      <svg {...common}>
        <circle cx="24" cy="24" r="17" stroke={c} strokeWidth="2.5" fill={c} fillOpacity="0.12" />
        <circle cx="24" cy="24" r="17" stroke={c} strokeWidth="1" strokeDasharray="3 4" opacity="0.5" />
        <circle cx="19" cy="21" r="3.4" fill={c} />
        <circle cx="30" cy="20" r="2.4" fill={c} opacity="0.8" />
        <circle cx="26" cy="30" r="4" fill={c} opacity="0.9" />
        <circle cx="17" cy="29" r="2" fill={c} opacity="0.6" />
      </svg>
    );
  }
  if (game === "neuro-quest") {
    // Neuron network: nodes + connecting axons
    return (
      <svg {...common}>
        <line x1="10" y1="14" x2="24" y2="24" stroke={c} strokeWidth="2" />
        <line x1="24" y1="24" x2="38" y2="16" stroke={c} strokeWidth="2" />
        <line x1="24" y1="24" x2="20" y2="38" stroke={c} strokeWidth="2" />
        <line x1="24" y1="24" x2="36" y2="34" stroke={c} strokeWidth="2" />
        <circle cx="24" cy="24" r="5.5" fill={c} />
        <circle cx="10" cy="14" r="3.5" fill={c} opacity="0.85" />
        <circle cx="38" cy="16" r="3" fill={c} opacity="0.85" />
        <circle cx="20" cy="38" r="3" fill={c} opacity="0.85" />
        <circle cx="36" cy="34" r="3" fill={c} opacity="0.85" />
      </svg>
    );
  }
  if (game === "evolab") {
    // DNA double helix
    return (
      <svg {...common}>
        <path d="M16 8 C34 18, 14 30, 32 40" stroke={c} strokeWidth="2.5" fill="none" />
        <path d="M32 8 C14 18, 34 30, 16 40" stroke={c} strokeWidth="2.5" fill="none" />
        <line x1="19" y1="14" x2="29" y2="14" stroke={c} strokeWidth="1.8" opacity="0.7" />
        <line x1="22" y1="24" x2="26" y2="24" stroke={c} strokeWidth="1.8" opacity="0.7" />
        <line x1="19" y1="34" x2="29" y2="34" stroke={c} strokeWidth="1.8" opacity="0.7" />
      </svg>
    );
  }
  // atom-dash — atom with orbiting electrons
  return (
    <svg {...common}>
      <ellipse cx="24" cy="24" rx="17" ry="7" stroke={c} strokeWidth="2" transform="rotate(30 24 24)" />
      <ellipse cx="24" cy="24" rx="17" ry="7" stroke={c} strokeWidth="2" transform="rotate(-30 24 24)" />
      <ellipse cx="24" cy="24" rx="17" ry="7" stroke={c} strokeWidth="2" transform="rotate(90 24 24)" opacity="0.7" />
      <circle cx="24" cy="24" r="4" fill={c} />
      <circle cx="41" cy="24" r="2.4" fill={c} />
      <circle cx="10" cy="18" r="2.4" fill={c} opacity="0.8" />
    </svg>
  );
}
