# SciVerse

Four science games, one hub. Next.js 14 (App Router) + Supabase + Stripe + Claude.

## What's here

```
app/
  page.tsx                  ← hub: four portal cards, streak, tier banner
  login/                    ← magic-link auth
  pricing/                  ← Free / Pro / School, wired to Stripe Checkout
  profile/                  ← XP, streak, stars
  leaderboard/              ← global top 50 (from a SQL view)
  school/                   ← teacher dashboard: join code + student roster
  (games)/cell-siege/       ← game shell, level select, gated levels
  api/
    hint/                   ← POST → Claude Haiku hint (Pro-gated)
    stripe/checkout/        ← creates a Checkout session
    stripe/webhook/         ← syncs subscriptions → Supabase (service role)
lib/
  supabase/{client,server}  ← browser + server (+ admin) Supabase clients
  stripe.ts                 ← lazy Stripe client + price map
  claude.ts                 ← Haiku hint wrapper (server-only)
  entitlements.ts           ← resolves tier (school > pro > free)
  gating.ts                 ← pure can-play / can-hint helpers (client-safe)
  types.ts                  ← GameId, Tier, the GAMES catalog
supabase/schema.sql         ← tables, RLS policies, triggers, streak RPC
```

## Setup

1. **Install** (Node 18+):
   ```bash
   npm install
   ```
2. **Supabase**: create a project, then run `supabase/schema.sql` in the SQL editor.
3. **Stripe**: create three recurring prices (Pro monthly, Pro yearly, School yearly)
   and a webhook pointing at `/api/stripe/webhook` for `checkout.session.completed`
   and `customer.subscription.*` events.
4. **Env**: copy `.env.example` → `.env.local` and fill in the keys.
5. **Run**:
   ```bash
   npm run dev
   ```

## Architecture notes

- **Tier gating** lives in two layers: `gating.ts` holds pure, client-safe
  predicates (`canPlayLevel`, `canUseHints`); `entitlements.ts` does the async
  Supabase lookup (`getEntitlement`) and is server-only. Client components import
  from `gating.ts` so the server bundle never leaks into the browser.
- **The hint system** (`lib/claude.ts`) uses `claude-haiku-4-5` — the cheapest
  current model — with a 150-token cap and a tutor system prompt that nudges
  rather than solves. The route (`/api/hint`) enforces the Pro/School gate before
  spending a token, and handles the `refusal` stop reason.
- **Stripe → Supabase** sync is one-directional: the webhook (service-role client,
  RLS bypassed) is the only writer of `subscriptions` / `school_licenses`. Clients
  read their own rows via RLS.
- **Games are self-contained** under `app/(games)/`. Cell Siege ships as a shell
  with a Phaser mount point; dropping the actual Phaser scene in later touches no
  other game.
