import Anthropic from "@anthropic-ai/sdk";
import type { GameId } from "@/lib/types";

// Server-only. Never import this into a client component — it reads the API key.
// Lazily constructed so `next build` doesn't require ANTHROPIC_API_KEY present.
let _anthropic: Anthropic | null = null;
function client(): Anthropic {
  if (!_anthropic) {
    _anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
  }
  return _anthropic;
}

// Haiku 4.5 is the cheapest current model — right call for short, high-volume
// in-game hints where latency and per-call cost matter more than deep reasoning.
const HINT_MODEL = "claude-haiku-4-5";

const SUBJECT_BY_GAME: Record<GameId, string> = {
  "cell-siege": "immunology and cell biology",
  "neuro-quest": "neuroscience and how neurons signal",
  evolab: "evolution and natural selection",
  "atom-dash": "chemistry and the periodic table",
};

export interface HintRequest {
  game: GameId;
  level: number;
  /** Short description of what the player is stuck on, from the game client. */
  situation: string;
  /** Optional: what the player already tried, to avoid repeating it. */
  attempted?: string;
}

export interface HintResult {
  hint: string;
  refused: boolean;
}

/**
 * Generate a single nudge-style hint. Deliberately constrained: one or two
 * sentences, scientifically grounded, never gives the full answer outright.
 */
export async function generateHint(req: HintRequest): Promise<HintResult> {
  const subject = SUBJECT_BY_GAME[req.game];

  const system = [
    `You are the in-game science tutor for SciVerse, an educational game.`,
    `The current game teaches ${subject}.`,
    `Give ONE short hint (max 2 sentences) that nudges the player forward.`,
    `Ground the hint in real science, but keep it playful and age-appropriate for teens.`,
    `Never reveal the complete solution — point toward the concept, not the exact moves.`,
    `Do not use markdown, lists, or preamble. Reply with the hint text only.`,
  ].join(" ");

  const userContent =
    `Level ${req.level}. The player is stuck on: ${req.situation}.` +
    (req.attempted ? ` They already tried: ${req.attempted}.` : "");

  const response = await client().messages.create({
    model: HINT_MODEL,
    max_tokens: 150,
    system,
    messages: [{ role: "user", content: userContent }],
  });

  if (response.stop_reason === "refusal") {
    return {
      hint: "Hmm, I can't hint on that one — try focusing on the level's main goal.",
      refused: true,
    };
  }

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join(" ")
    .trim();

  return {
    hint: text || "Look closely at what changed on the board since your last move.",
    refused: false,
  };
}
