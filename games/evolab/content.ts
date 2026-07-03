// ============================================================
// EvoLab — content & genetics engine (pure). Artificial-selection
// evolution sim: choose parents, breed, watch traits shift over
// generations under a habitat's selection pressure.
// ============================================================

export type GeneKey = "size" | "speed" | "insulation" | "camouflage" | "toxicity" | "metabolism";

export const GENES: { key: GeneKey; label: string }[] = [
  { key: "size", label: "Size" },
  { key: "speed", label: "Speed" },
  { key: "insulation", label: "Insulation" },
  { key: "camouflage", label: "Camouflage" },
  { key: "toxicity", label: "Toxicity" },
  { key: "metabolism", label: "Metabolism" },
];

export type Genome = Record<GeneKey, number>; // each 0..100

export interface EvoLevel {
  name: string;
  habitat: string;
  brief: string; // science hook
  bg: string; // habitat background (drives camouflage)
  target: GeneKey; // headline trait you must evolve
  threshold: number; // population mean of target must reach this
  maxGen: number; // fail if you exceed this many generations
  pressure: Partial<Record<GeneKey, number>>; // what the habitat rewards (for fitness display)
}

export const POP_SIZE = 8;
const MUTATION_SD = 8;

export const EVO_LEVELS: EvoLevel[] = [
  {
    name: "Frostpeak",
    habitat: "Arctic tundra",
    brief:
      "In brutal cold, thick insulation is survival. Breed your warmest creatures each generation — that's directional selection.",
    bg: "#1e3a5f",
    target: "insulation",
    threshold: 78,
    maxGen: 9,
    pressure: { insulation: 1, metabolism: -0.3 },
  },
  {
    name: "Nightjungle",
    habitat: "Predator-dense rainforest",
    brief:
      "Predators hunt by sight. Creatures that blend into the dark leaves survive to reproduce — select for camouflage.",
    bg: "#14342b",
    target: "camouflage",
    threshold: 78,
    maxGen: 9,
    pressure: { camouflage: 1, speed: 0.4 },
  },
  {
    name: "Sunscorch Dunes",
    habitat: "Desert",
    brief:
      "Water is scarce. An efficient metabolism wastes less — and smaller bodies lose less heat. Evolve metabolism.",
    bg: "#7c5a2e",
    target: "metabolism",
    threshold: 76,
    maxGen: 9,
    pressure: { metabolism: 1, size: -0.4 },
  },
  {
    name: "Venommarsh",
    habitat: "Toxic swamp",
    brief:
      "Nothing wants to eat something poisonous. Here, chemical defense (toxicity) is the trait that gets passed on.",
    bg: "#3b2a4d",
    target: "toxicity",
    threshold: 78,
    maxGen: 9,
    pressure: { toxicity: 1 },
  },
  {
    name: "Open Plain",
    habitat: "Grassland with fast predators",
    brief:
      "On open ground there's nowhere to hide — only outrunning works. Speed is selected hard; being small helps.",
    bg: "#3f5e2a",
    target: "speed",
    threshold: 80,
    maxGen: 9,
    pressure: { speed: 1, size: -0.3 },
  },
  {
    name: "Twin Winters",
    habitat: "Cold, predator-rich highlands",
    brief:
      "Two pressures at once — freezing AND hunted. You must raise insulation while camouflage also matters. Trade-offs are real.",
    bg: "#243b52",
    target: "insulation",
    threshold: 76,
    maxGen: 10,
    pressure: { insulation: 1, camouflage: 0.7 },
  },
];

// ── Genetics ────────────────────────────────────────────────
function gaussian(sd: number): number {
  // Box–Muller. Math.random is fine in app/game code (not a workflow sandbox).
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * sd;
}
const clamp = (n: number) => Math.max(0, Math.min(100, n));

export function randomGenome(): Genome {
  // Start low-to-mid so the population must actually evolve upward.
  const g = {} as Genome;
  for (const { key } of GENES) g[key] = clamp(28 + Math.random() * 28);
  return g;
}

// One offspring from two random parents in the selected pool, with mutation.
export function breed(parents: Genome[]): Genome {
  const a = parents[Math.floor(Math.random() * parents.length)];
  const b = parents[Math.floor(Math.random() * parents.length)];
  const child = {} as Genome;
  for (const { key } of GENES) child[key] = clamp((a[key] + b[key]) / 2 + gaussian(MUTATION_SD));
  return child;
}

export function nextGeneration(selected: Genome[]): Genome[] {
  return Array.from({ length: POP_SIZE }, () => breed(selected));
}

export function meanTrait(pop: Genome[], key: GeneKey): number {
  return pop.reduce((s, g) => s + g[key], 0) / pop.length;
}

// Fitness 0..100 = how well a creature matches what the habitat rewards.
export function fitness(g: Genome, level: EvoLevel): number {
  let score = 0;
  let weight = 0;
  for (const [k, w] of Object.entries(level.pressure) as [GeneKey, number][]) {
    const v = w >= 0 ? g[k] : 100 - g[k];
    score += v * Math.abs(w);
    weight += Math.abs(w);
  }
  return weight ? Math.round(score / weight) : 50;
}

// Encode / decode a genome for share-by-URL (?dna=...).
export function encodeGenome(g: Genome): string {
  return GENES.map(({ key }) => Math.round(g[key]).toString(36).padStart(2, "0")).join("");
}
export function decodeGenome(s: string): Genome | null {
  if (s.length !== GENES.length * 2) return null;
  const g = {} as Genome;
  GENES.forEach(({ key }, i) => {
    g[key] = clamp(parseInt(s.slice(i * 2, i * 2 + 2), 36));
  });
  return g;
}
