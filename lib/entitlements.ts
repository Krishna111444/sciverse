import { createClient } from "@/lib/supabase/server";
import type { Tier } from "@/lib/types";

// Re-export the pure gating helpers so server callers can import from one place.
export { canPlayGame, canPlayLevel, canUseHints } from "@/lib/gating";

// Subscription statuses that count as "paying".
const ACTIVE_STATUSES = new Set(["active", "trialing", "past_due"]);

export interface Entitlement {
  tier: Tier;
  userId: string | null;
}

/**
 * Resolve the current user's tier. Order of precedence:
 * school membership > individual Pro subscription > free.
 * School wins because it also unlocks classroom features.
 */
export async function getEntitlement(): Promise<Entitlement> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { tier: "free", userId: null };

  // School: member of any active license, or a teacher who owns one
  const { data: membership } = await supabase
    .from("school_members")
    .select("license_id, school_licenses!inner(status)")
    .eq("user_id", user.id)
    .eq("school_licenses.status", "active")
    .limit(1)
    .maybeSingle();

  const { data: ownLicense } = await supabase
    .from("school_licenses")
    .select("id")
    .eq("teacher_id", user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (membership || ownLicense) return { tier: "school", userId: user.id };

  // Individual Pro
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (sub && ACTIVE_STATUSES.has(sub.status)) {
    return { tier: "pro", userId: user.id };
  }

  return { tier: "free", userId: user.id };
}
