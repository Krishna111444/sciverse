import Link from "next/link";
import { getEntitlement, canPlayGame } from "@/lib/entitlements";
import { AtomShell } from "./AtomShell";

export default async function AtomDashPage() {
  const { tier, userId } = await getEntitlement();

  if (!canPlayGame(tier, "atom-dash")) {
    return (
      <main className="mx-auto max-w-lg px-6 py-16 text-center">
        <span className="text-xs uppercase tracking-widest text-atom">Atom Dash · Pro</span>
        <h1 className="mt-3 font-display text-3xl text-slate-100">Build molecules at speed.</h1>
        <p className="mt-3 text-slate-400">
          Atom Dash is part of SciVerse Pro — eight levels of lane-running chemistry
          where you assemble real molecules atom by atom, from water to glucose.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href={userId ? "/pricing" : "/login"}
            className="rounded-lg bg-atom px-5 py-2.5 font-medium text-void hover:opacity-90"
          >
            {userId ? "Unlock with Pro" : "Sign in to continue"}
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-panel-edge px-5 py-2.5 text-slate-200 hover:bg-panel-edge"
          >
            Back to hub
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/" className="text-sm text-slate-500 hover:text-slate-300">
          ← Hub
        </Link>
        <span className="text-xs uppercase tracking-widest text-atom">Atom Dash · {tier} tier</span>
      </div>
      <AtomShell tier={tier} />
    </main>
  );
}
