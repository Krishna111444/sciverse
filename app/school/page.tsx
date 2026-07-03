import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Teacher dashboard: shows the classroom license, join code, and student roster.
export default async function SchoolDashboard() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: license } = await supabase
    .from("school_licenses")
    .select("*")
    .eq("teacher_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (!license) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <Link href="/" className="text-sm text-slate-500 hover:text-slate-300">
          ← Back to hub
        </Link>
        <h1 className="mt-6 font-display text-4xl text-slate-100">For schools</h1>
        <p className="mt-3 text-slate-400">
          A classroom license gives your whole class access to all four games,
          plus a progress dashboard, quiz mode, and curriculum worksheets — $99/year.
        </p>
        <Link
          href="/pricing"
          className="mt-6 inline-block rounded-lg bg-evo px-5 py-2.5 font-medium text-void hover:opacity-90"
        >
          Get a classroom license
        </Link>
      </main>
    );
  }

  // Roster + per-student progress (RLS lets the teacher read their class).
  const { data: members } = await supabase
    .from("school_members")
    .select("user_id, joined_at, profiles(display_name, xp)")
    .eq("license_id", license.id);

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Link href="/" className="text-sm text-slate-500 hover:text-slate-300">
        ← Back to hub
      </Link>
      <h1 className="mt-6 font-display text-4xl text-slate-100">{license.school_name}</h1>

      <div className="mt-6 flex items-center gap-4 rounded-xl border border-evo/40 bg-panel px-5 py-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Class join code</p>
          <p className="font-display text-2xl tracking-widest text-evo">{license.join_code}</p>
        </div>
        <p className="ml-auto text-sm text-slate-400">
          {members?.length ?? 0} / {license.seats} seats used
        </p>
      </div>

      <h2 className="mt-8 font-display text-xl text-slate-200">Students</h2>
      <ul className="mt-3 divide-y divide-panel-edge overflow-hidden rounded-2xl border border-panel-edge bg-panel">
        {(members ?? []).map((m) => {
          const p = m.profiles as unknown as { display_name: string | null; xp: number } | null;
          return (
            <li key={m.user_id} className="flex items-center justify-between px-5 py-3">
              <span className="text-slate-200">{p?.display_name ?? "Student"}</span>
              <span className="text-sm text-bio">{(p?.xp ?? 0).toLocaleString()} XP</span>
            </li>
          );
        })}
        {(!members || members.length === 0) && (
          <li className="px-5 py-8 text-center text-sm text-slate-500">
            No students yet — share the join code above.
          </li>
        )}
      </ul>
    </main>
  );
}
