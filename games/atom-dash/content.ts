// ============================================================
// Atom Dash — content (pure). A 3-lane reflex runner where you
// catch the atoms that build a target molecule and dodge the rest.
// ============================================================

export const AW = 600; // canvas width
export const AH = 520; // canvas height
export const HUD = 96; // top HUD height
export const LANES = 3;

export interface Element {
  symbol: string;
  name: string;
  color: number;
}

export const ELEMENTS: Record<string, Element> = {
  H: { symbol: "H", name: "Hydrogen", color: 0xe2e8f0 },
  O: { symbol: "O", name: "Oxygen", color: 0xf87171 },
  C: { symbol: "C", name: "Carbon", color: 0x94a3b8 },
  N: { symbol: "N", name: "Nitrogen", color: 0x818cf8 },
  Na: { symbol: "Na", name: "Sodium", color: 0xfbbf24 },
  Cl: { symbol: "Cl", name: "Chlorine", color: 0x34d399 },
};

export interface Molecule {
  formula: string;
  name: string;
  atoms: Record<string, number>;
}

const M: Record<string, Molecule> = {
  H2O: { formula: "H₂O", name: "Water", atoms: { H: 2, O: 1 } },
  O2: { formula: "O₂", name: "Oxygen gas", atoms: { O: 2 } },
  CO2: { formula: "CO₂", name: "Carbon dioxide", atoms: { C: 1, O: 2 } },
  N2: { formula: "N₂", name: "Nitrogen gas", atoms: { N: 2 } },
  CH4: { formula: "CH₄", name: "Methane", atoms: { C: 1, H: 4 } },
  NH3: { formula: "NH₃", name: "Ammonia", atoms: { N: 1, H: 3 } },
  NaCl: { formula: "NaCl", name: "Salt", atoms: { Na: 1, Cl: 1 } },
  HCl: { formula: "HCl", name: "Hydrochloric acid", atoms: { H: 1, Cl: 1 } },
  C6H12O6: { formula: "C₆H₁₂O₆", name: "Glucose", atoms: { C: 6, H: 12, O: 6 } },
};

export interface AtomLevel {
  name: string;
  molecules: Molecule[];
  speed: number; // px/sec fall speed
  lives: number;
}

export const ATOM_LEVELS: AtomLevel[] = [
  { name: "Water & Air", molecules: [M.H2O, M.O2, M.CO2], speed: 70, lives: 5 },
  { name: "The Atmosphere", molecules: [M.N2, M.O2, M.CO2], speed: 82, lives: 5 },
  { name: "Salt & Acid", molecules: [M.NaCl, M.HCl, M.H2O], speed: 92, lives: 5 },
  { name: "Simple Organics", molecules: [M.CH4, M.NH3, M.CO2], speed: 100, lives: 4 },
  { name: "Reactive Mix", molecules: [M.HCl, M.NH3, M.NaCl, M.O2], speed: 112, lives: 4 },
  { name: "Biomolecules", molecules: [M.H2O, M.CO2, M.C6H12O6], speed: 108, lives: 4 },
  { name: "Fast Lab", molecules: [M.CH4, M.NaCl, M.NH3, M.HCl, M.O2], speed: 124, lives: 4 },
  { name: "Master Synthesis", molecules: [M.C6H12O6, M.NH3, M.CO2, M.HCl], speed: 134, lives: 3 },
];

// All symbols that can appear as distractors.
export const SPAWN_POOL = Object.keys(ELEMENTS);
