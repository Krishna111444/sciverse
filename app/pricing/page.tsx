"use client";

import { useState } from "react";
import Link from "next/link";
import type { PlanKey } from "@/lib/stripe";

const TIERS = [
  {
    name: "Free",
    price: "$0",
    cadence: "forever",
    plan: null as PlanKey | null,
    accent: "text-bio",
    features: ["Cell Siege levels 1–10", "Profile & daily streak", "Global leaderboard"],
  },
  {
    name: "Pro",
    price: "$4.99",
    cadence: "/month · or $29.99/yr",
    plan: "proMonthly" as PlanKey,
    accent: "text-neuro",
    highlight: true,
    features: [
      "All four games, every level",
      "AI-powered science hints",
      "Offline mode",
      "Everything in Free",
    ],
  },
  {
    name: "School",
    price: "$99",
    cadence: "/classroom / year",
    plan: "schoolYearly" as PlanKey,
    accent: "text-evo",
    features: [
      "Whole class access",
      "Teacher dashboard & quiz mode",
      "Curriculum-aligned worksheets",
      "Progress tracking",
    ],
  },
];

export default function PricingPage() {
  const [loading, setLoading] = useState<string | null>(null);

  async function checkout(plan: PlanKey) {
    setLoading(plan);
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan }),
    });
    const data = await res.json();
    if (res.status === 401) {
      window.location.href = "/login";
      return;
    }
    if (data.url) window.location.href = data.url;
    else setLoading(null);
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <Link href="/" className="text-sm text-slate-500 hover:text-slate-300">
        ← Back to hub
      </Link>
      <h1 className="mt-6 font-display text-4xl text-slate-100">Pick your plan</h1>
      <p className="mt-2 text-slate-400">
        Start free. Upgrade any time. Cancel any time.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        {TIERS.map((t) => (
          <div
            key={t.name}
            className={`flex flex-col rounded-2xl border bg-panel p-6 ${
              t.highlight ? "border-neuro/60" : "border-panel-edge"
            }`}
          >
            <h2 className={`font-display text-2xl ${t.accent}`}>{t.name}</h2>
            <p className="mt-3">
              <span className="text-3xl font-semibold text-slate-100">{t.price}</span>
              <span className="ml-1 text-sm text-slate-500">{t.cadence}</span>
            </p>

            <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-300">
              {t.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <span className={t.accent}>✓</span> {f}
                </li>
              ))}
            </ul>

            {t.plan ? (
              <button
                onClick={() => checkout(t.plan!)}
                disabled={loading !== null}
                className={`mt-6 rounded-lg py-2.5 font-medium text-void disabled:opacity-50 ${
                  t.highlight ? "bg-neuro" : "bg-evo"
                } hover:opacity-90`}
              >
                {loading === t.plan ? "Redirecting…" : `Choose ${t.name}`}
              </button>
            ) : (
              <Link
                href="/login"
                className="mt-6 rounded-lg border border-panel-edge py-2.5 text-center font-medium text-slate-200 hover:bg-panel-edge"
              >
                Start free
              </Link>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
