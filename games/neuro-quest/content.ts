// ============================================================
// NeuroQuest — content (pure data). A drag-to-wire circuit puzzle.
// The player draws axons between neurons and fires the network.
// ============================================================

export type NeuronKind = "source" | "inter" | "target" | "avoid" | "inhibitory";

export interface Neuron {
  id: string;
  x: number; // logical canvas coords (board is 640x440)
  y: number;
  kind: NeuronKind;
  threshold: number; // net input needed to fire (ignored for source/inhibitory)
}

export interface Edge {
  from: string;
  to: string;
}

export interface NeuroLevel {
  name: string;
  concept: string; // one-line teaching hook shown above the board
  neurons: Neuron[];
  preset: Edge[]; // fixed wiring that's part of the puzzle
  budget: number; // how many axons the player may draw
  optimal: number; // draw this many or fewer for full marks
}

export const BOARD_W = 640;
export const BOARD_H = 440;

// Auto-active kinds fire on their own at the start.
export function isSourceKind(k: NeuronKind) {
  return k === "source" || k === "inhibitory";
}

// Sign a neuron contributes down its outgoing axons.
export function signOf(k: NeuronKind) {
  return k === "inhibitory" ? -1 : 1;
}

export const NEURO_LEVELS: NeuroLevel[] = [
  {
    name: "First Signal",
    concept: "Neurons talk through axons. Wire the sensory neuron to the motor neuron to fire it.",
    neurons: [
      { id: "S", x: 90, y: 220, kind: "source", threshold: 0 },
      { id: "T", x: 550, y: 220, kind: "target", threshold: 1 },
    ],
    preset: [],
    budget: 1,
    optimal: 1,
  },
  {
    name: "Summation",
    concept: "A neuron only fires when its inputs add up past its threshold. This target needs two.",
    neurons: [
      { id: "S1", x: 90, y: 140, kind: "source", threshold: 0 },
      { id: "S2", x: 90, y: 300, kind: "source", threshold: 0 },
      { id: "T", x: 550, y: 220, kind: "target", threshold: 2 },
    ],
    preset: [],
    budget: 2,
    optimal: 2,
  },
  {
    name: "Divergence",
    concept: "One neuron can signal many at once. Fan the axon out to all three targets.",
    neurons: [
      { id: "S", x: 90, y: 220, kind: "source", threshold: 0 },
      { id: "T1", x: 550, y: 110, kind: "target", threshold: 1 },
      { id: "T2", x: 550, y: 220, kind: "target", threshold: 1 },
      { id: "T3", x: 550, y: 330, kind: "target", threshold: 1 },
    ],
    preset: [],
    budget: 3,
    optimal: 3,
  },
  {
    name: "Overcoming Inhibition",
    concept: "An inhibitory neuron is suppressing the target (−1). Stack enough excitation to overpower it.",
    neurons: [
      { id: "S1", x: 90, y: 130, kind: "source", threshold: 0 },
      { id: "S2", x: 90, y: 310, kind: "source", threshold: 0 },
      { id: "N", x: 320, y: 220, kind: "inhibitory", threshold: 0 },
      { id: "T", x: 550, y: 220, kind: "target", threshold: 1 },
    ],
    preset: [{ from: "N", to: "T" }],
    budget: 2,
    optimal: 2,
  },
  {
    name: "Silence the Decoy",
    concept: "The decoy is being driven ON. Use inhibition to switch it OFF — and still fire the target.",
    neurons: [
      { id: "S", x: 90, y: 130, kind: "source", threshold: 0 },
      { id: "A", x: 90, y: 320, kind: "source", threshold: 0 },
      { id: "N", x: 320, y: 320, kind: "inhibitory", threshold: 0 },
      { id: "T", x: 550, y: 130, kind: "target", threshold: 1 },
      { id: "D", x: 550, y: 320, kind: "avoid", threshold: 1 },
    ],
    preset: [{ from: "A", to: "D" }],
    budget: 2,
    optimal: 2,
  },
  {
    name: "Reflex Circuit",
    concept: "Put it together: fire the target (needs two inputs) and keep the decoy silent.",
    neurons: [
      { id: "S1", x: 90, y: 110, kind: "source", threshold: 0 },
      { id: "S2", x: 90, y: 230, kind: "source", threshold: 0 },
      { id: "A", x: 90, y: 360, kind: "source", threshold: 0 },
      { id: "N", x: 320, y: 360, kind: "inhibitory", threshold: 0 },
      { id: "T", x: 550, y: 170, kind: "target", threshold: 2 },
      { id: "D", x: 550, y: 360, kind: "avoid", threshold: 1 },
    ],
    preset: [{ from: "A", to: "D" }],
    budget: 4,
    optimal: 3,
  },
];

// Latching propagation: auto-active neurons fire, then any neuron whose net
// input reaches its threshold fires, repeated until stable.
export function propagate(level: NeuroLevel, playerEdges: Edge[]): Set<string> {
  const byId = new Map(level.neurons.map((n) => [n.id, n]));
  const edges = [...level.preset, ...playerEdges];
  const active = new Set<string>(
    level.neurons.filter((n) => isSourceKind(n.kind)).map((n) => n.id)
  );

  let changed = true;
  while (changed) {
    changed = false;
    for (const n of level.neurons) {
      if (isSourceKind(n.kind) || active.has(n.id)) continue;
      let net = 0;
      for (const e of edges) {
        if (e.to !== n.id || !active.has(e.from)) continue;
        net += signOf(byId.get(e.from)!.kind);
      }
      if (net >= n.threshold) {
        active.add(n.id);
        changed = true;
      }
    }
  }
  return active;
}

export function isSolved(level: NeuroLevel, active: Set<string>): boolean {
  const targetsOn = level.neurons.filter((n) => n.kind === "target").every((n) => active.has(n.id));
  const avoidsOff = level.neurons.filter((n) => n.kind === "avoid").every((n) => !active.has(n.id));
  return targetsOn && avoidsOff;
}
