import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getEntitlement } from "@/lib/entitlements";

export default async function ProfilePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { tier } = await getEntitlement();

  const [{ data: profile }, { data: streak }, { data: progress }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("streaks").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("progress").select("game, level, stars").eq("user_id", user.id),
  ]);

  const totalStars = (progress ?? []).reduce((sum, p) => sum + p.stars, 0);

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/" className="text-sm text-slate-500 hover:text-slate-300">
        ← Back to hub
      </Link>

      <h1 className="mt-6 font-display text-4xl text-slate-100">
        {profile?.display_name ?? "Explorer"}
      </h1>
      <p className="mt-1 text-sm capitalize text-neuro">{tier} plan</p>

      <div className="mt-8 grid grid-cols-3 gap-4">
        <Stat label="XP" value={(profile?.xp ?? 0).toLocaleString()} />
        <Stat label="Day streak" value={String(streak?.current_streak ?? 0)} />
        <Stat label="Stars earned" value={String(totalStars)} />
      </div>

      {tier === "free" && (
        <Link
          href="/pricing"
          className="mt-8 block rounded-xl bg-neuro py-3 text-center font-medium text-void hover:opacity-90"
        >
          Upgrade to Pro
        </Link>
      )}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-panel-edge bg-panel p-4 text-center">
      <p className="font-display text-2xl text-slate-100">{value}</p>
      <p className="mt-1 text-xs uppercase tracking-wide text-slate-500">{label}</p>
    </div>
  );
}
