export type GameId = "cell-siege" | "neuro-quest" | "evolab" | "atom-dash";

export type Tier = "free" | "pro" | "school";

export interface Profile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar: string;
  xp: number;
  created_at: string;
}

export interface Progress {
  user_id: string;
  game: GameId;
  level: number;
  stars: number;
  best_score: number;
  completed_at: string | null;
}

export interface Streak {
  current_streak: number;
  longest_streak: number;
  last_played_on: string | null;
}

export interface GameMeta {
  id: GameId;
  title: string;
  tagline: string;
  subject: string;
  accent: string;       // tailwind color key
  status: "live" | "pro" | "coming-soon";
  freeLevels: number;   // levels playable on the free tier
  totalLevels: number;
}

export const GAMES: GameMeta[] = [
  {
    id: "cell-siege",
    title: "Cell Siege",
    tagline: "Command the immune system. Defend the body.",
    subject: "Immunology",
    accent: "bio",
    status: "live",
    freeLevels: 10,
    totalLevels: 30,
  },
  {
    id: "neuro-quest",
    title: "NeuroQuest",
    tagline: "Wire neurons. Fire signals. Build a brain.",
    subject: "Neuroscience",
    accent: "neuro",
    status: "pro",
    freeLevels: 0,
    totalLevels: 24,
  },
  {
    id: "evolab",
    title: "EvoLab",
    tagline: "Evolve creatures. Share your weirdest builds.",
    subject: "Evolution",
    accent: "evo",
    status: "coming-soon",
    freeLevels: 0,
    totalLevels: 0,
  },
  {
    id: "atom-dash",
    title: "Atom Dash",
    tagline: "Outrun entropy through the periodic table.",
    subject: "Chemistry",
    accent: "atom",
    status: "coming-soon",
    freeLevels: 0,
    totalLevels: 0,
  },
];
