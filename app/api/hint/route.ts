import { NextResponse } from "next/server";
import { getEntitlement } from "@/lib/entitlements";
import { canUseHints } from "@/lib/entitlements";
import { generateHint, type HintRequest } from "@/lib/claude";
import { GAMES, type GameId } from "@/lib/types";

// POST /api/hint — returns a single AI hint. Gated to paying tiers.
export async function POST(req: Request) {
  const { tier, userId } = await getEntitlement();

  if (!userId) {
    return NextResponse.json({ error: "Sign in to use hints" }, { status: 401 });
  }
  if (!canUseHints(tier)) {
    return NextResponse.json(
      { error: "AI hints are a Pro feature", upgrade: true },
      { status: 402 }
    );
  }

  const body = (await req.json()) as Partial<HintRequest>;
  const game = body.game as GameId;

  if (!GAMES.some((g) => g.id === game) || typeof body.situation !== "string") {
    return NextResponse.json({ error: "Invalid hint request" }, { status: 400 });
  }

  try {
    const result = await generateHint({
      game,
      level: body.level ?? 1,
      situation: body.situation.slice(0, 400), // cap client-supplied text
      attempted: body.attempted?.slice(0, 400),
    });
    return NextResponse.json(result);
  } catch (err) {
    console.error("Hint generation failed:", err);
    return NextResponse.json(
      { error: "Hint unavailable, try again shortly" },
      { status: 502 }
    );
  }
}
