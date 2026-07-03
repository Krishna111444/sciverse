// ============================================================
// Cell Siege — game content & layout (pure data, no Phaser).
// Safe to import anywhere. The Phaser scene reads these.
// ============================================================

// ── Layout constants (game-space pixels) ────────────────────
export const COLS = 11;
export const ROWS = 7;
export const TILE = 56;
export const HUD_H = 52;
export const BAR_H = 86;
export const PLAY_W = COLS * TILE; // 616
export const PLAY_H = ROWS * TILE; // 392
export const GAME_W = PLAY_W; // 616
export const GAME_H = HUD_H + PLAY_H + BAR_H; // 530

// Center of a grid cell in game-space (play area is offset below the HUD).
export function cellCenter(c: number, r: number) {
  return { x: c * TILE + TILE / 2, y: HUD_H + r * TILE + TILE / 2 };
}

// ── Immune defenders ────────────────────────────────────────
export type CellId = "macrophage" | "neutrophil" | "bcell" | "tcell" | "mast";

export interface CellDef {
  id: CellId;
  name: string;
  glyph: string;
  science: string;
  cost: number;
  range: number; // px
  damage: number;
  fireRate: number; // ms between shots
  color: number;
  bulletColor: number;
  slow?: number; // speed multiplier applied on hit (mast cell)
  splash?: number; // splash radius in px (macrophage)
}

export const CELLS: CellDef[] = [
  {
    id: "neutrophil",
    name: "Neutrophil",
    glyph: "N",
    science: "First responder of the immune system — swarms invaders within minutes.",
    cost: 40,
    range: 92,
    damage: 5,
    fireRate: 340,
    color: 0x38bdf8,
    bulletColor: 0x7dd3fc,
  },
  {
    id: "macrophage",
    name: "Macrophage",
    glyph: "M",
    science: "Engulfs pathogens whole through phagocytosis — hits everything nearby.",
    cost: 55,
    range: 70,
    damage: 9,
    fireRate: 850,
    color: 0x34d399,
    bulletColor: 0x6ee7b7,
    splash: 34,
  },
  {
    id: "mast",
    name: "Mast Cell",
    glyph: "H",
    science: "Releases histamine that slows invaders down and calls in reinforcements.",
    cost: 60,
    range: 104,
    damage: 2,
    fireRate: 700,
    color: 0xa78bfa,
    bulletColor: 0xc4b5fd,
    slow: 0.45,
  },
  {
    id: "bcell",
    name: "B-Cell",
    glyph: "B",
    science: "Fires antibodies that lock onto and neutralize specific pathogens.",
    cost: 80,
    range: 134,
    damage: 15,
    fireRate: 800,
    color: 0xfbbf24,
    bulletColor: 0xfde68a,
  },
  {
    id: "tcell",
    name: "T-Cell",
    glyph: "T",
    science: "Cytotoxic killer — punches holes in infected cells with deadly precision.",
    cost: 120,
    range: 112,
    damage: 42,
    fireRate: 1150,
    color: 0xf472b6,
    bulletColor: 0xf9a8d4,
  },
];

// ── Pathogens ───────────────────────────────────────────────
export type PathogenId = "bacterium" | "virus" | "fungus" | "biofilm";

export interface PathogenDef {
  id: PathogenId;
  name: string;
  hp: number;
  speed: number; // px/sec
  reward: number; // ATP granted on kill
  baseDamage: number; // lives removed if it reaches the organ
  radius: number;
  color: number;
}

export const PATHOGENS: Record<PathogenId, PathogenDef> = {
  bacterium: { id: "bacterium", name: "Bacterium", hp: 30, speed: 42, reward: 12, baseDamage: 1, radius: 12, color: 0xf87171 },
  virus: { id: "virus", name: "Virus", hp: 18, speed: 82, reward: 10, baseDamage: 1, radius: 9, color: 0xe879f9 },
  fungus: { id: "fungus", name: "Fungus", hp: 95, speed: 26, reward: 22, baseDamage: 2, radius: 16, color: 0xfb923c },
  biofilm: { id: "biofilm", name: "Biofilm", hp: 420, speed: 20, reward: 110, baseDamage: 5, radius: 22, color: 0x991b1b },
};

// ── Regions: each is a list of grid waypoints the path follows ─
export type RegionKey = "A" | "B" | "C";

export const REGIONS: Record<RegionKey, { c: number; r: number }[]> = {
  // Bloodstream
  A: [
    { c: -1, r: 1 },
    { c: 9, r: 1 },
    { c: 9, r: 3 },
    { c: 1, r: 3 },
    { c: 1, r: 5 },
    { c: 10, r: 5 },
  ],
  // Lungs
  B: [
    { c: -1, r: 5 },
    { c: 9, r: 5 },
    { c: 9, r: 1 },
    { c: 2, r: 1 },
    { c: 2, r: 3 },
    { c: 10, r: 3 },
  ],
  // Gut
  C: [
    { c: -1, r: 3 },
    { c: 2, r: 3 },
    { c: 2, r: 5 },
    { c: 8, r: 5 },
    { c: 8, r: 1 },
    { c: 10, r: 1 },
  ],
};

export const REGION_NAMES: Record<RegionKey, string> = {
  A: "Bloodstream",
  B: "Lungs",
  C: "Gut",
};

// Expand orthogonal waypoints into the list of grid cells the path covers
// (used to mark which tiles are NOT buildable).
export function pathCells(region: RegionKey): { c: number; r: number }[] {
  const wp = REGIONS[region];
  const cells: { c: number; r: number }[] = [];
  for (let i = 0; i < wp.length - 1; i++) {
    const a = wp[i];
    const b = wp[i + 1];
    const dc = Math.sign(b.c - a.c);
    const dr = Math.sign(b.r - a.r);
    let c = a.c;
    let r = a.r;
    cells.push({ c, r });
    while (c !== b.c || r !== b.r) {
      c += dc;
      r += dr;
      cells.push({ c, r });
    }
  }
  return cells.filter((p) => p.c >= 0 && p.c < COLS && p.r >= 0 && p.r < ROWS);
}

// ── Level plan generator ────────────────────────────────────
export interface EnemyGroup {
  type: PathogenId;
  count: number;
  spacing: number; // ms between spawns within the group
}
export interface Wave {
  groups: EnemyGroup[];
}
export interface LevelPlan {
  region: RegionKey;
  lives: number;
  startATP: number;
  hpScale: number;
  waves: Wave[];
}

export function buildLevel(n: number): LevelPlan {
  const region: RegionKey = n <= 10 ? "A" : n <= 20 ? "B" : "C";
  const waveCount = Math.min(3 + Math.floor(n / 4), 8);
  const hpScale = 1 + (n - 1) * 0.07;
  const waves: Wave[] = [];

  for (let w = 1; w <= waveCount; w++) {
    const groups: EnemyGroup[] = [
      { type: "bacterium", count: 3 + w + Math.floor(n / 3), spacing: 650 },
    ];
    if (n >= 2 || w >= 2)
      groups.push({ type: "virus", count: 1 + Math.floor(w / 2) + Math.floor(n / 5), spacing: 470 });
    if (n >= 4)
      groups.push({ type: "fungus", count: Math.floor(w / 2) + Math.floor(n / 8), spacing: 900 });

    const isFinal = w === waveCount;
    if (isFinal && n % 5 === 0)
      groups.push({ type: "biofilm", count: n >= 15 ? 2 : 1, spacing: 1500 });

    waves.push({ groups: groups.filter((g) => g.count > 0) });
  }

  return { region, lives: 20, startATP: 140 + n * 8, hpScale, waves };
}

// ── Science cards (shown between waves) ─────────────────────
export const FACTS: string[] = [
  "Your body makes about 100 billion neutrophils every single day.",
  "Macrophage means 'big eater' in Greek — one can engulf 100+ bacteria.",
  "Antibodies are Y-shaped proteins; each locks onto one specific target.",
  "A single T-cell can kill many infected cells, one after another.",
  "Histamine from mast cells is why allergies make you itch and swell.",
  "Vaccines train B-cells to remember a pathogen for years — sometimes life.",
  "Fever isn't the infection — it's your immune system turning up the heat to fight it.",
  "Biofilms are bacterial cities: slimy colonies that resist antibiotics.",
  "Viruses aren't technically alive — they hijack your cells to copy themselves.",
  "Your gut holds ~70% of your immune system's cells.",
];
