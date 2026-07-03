import Link from "next/link";
import { redirect } from "next/navigation";
import { getEntitlement, canPlayGame } from "@/lib/entitlements";
import { GAMES } from "@/lib/types";
import { GameShell } from "./GameShell";

const META = GAMES.find((g) => g.id === "cell-siege")!;

export default async function CellSiegePage() {
  const { tier } = await getEntitlement();

  if (!canPlayGame(tier, "cell-siege")) {
    redirect("/login");
  }

  // Free tier gets levels 1–10; Pro/School get all 30.
  const maxLevel = tier === "free" ? META.freeLevels : META.totalLevels;

  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/" className="text-sm text-slate-500 hover:text-slate-300">
          ← Hub
        </Link>
        <span className="text-xs uppercase tracking-widest text-bio">
          Cell Siege · {tier} tier
        </span>
      </div>

      <GameShell tier={tier} maxLevel={maxLevel} totalLevels={META.totalLevels} />
    </main>
  );
}
