# Getting SciVerse live on the internet

Follow these in order. The **minimum to see it live today is just Step 1 + Step 4**
(Supabase + Vercel). Stripe and Anthropic can be added later — the app runs without
them (payments and AI hints are simply disabled until you add those keys).

## Where does this get deployed? (read this first)

SciVerse is a **web app** built with Next.js. The right home for it is **Vercel** —
the company that makes Next.js. It's free to start, deploys in ~2 minutes, and gives
you a live URL. That's Step 4 below.

**Is it a mobile app?** It's a **responsive web app that works on any phone browser**,
and it's also a **PWA** (Progressive Web App): on a phone, open your live URL in Chrome
or Safari and choose "Add to Home Screen" — SciVerse installs an icon and runs
full-screen with no browser bars, just like a native app. The layout, game boards, and
on-screen controls (Atom Dash has ◀ ▶ buttons since phones have no keyboard) are all
built to fit a phone screen.

**Do I need the Apple App Store / Google Play?** Not to launch, and not to make money —
the PWA covers phones today. If you later want a store listing specifically, the app can
be wrapped with a tool called **Capacitor** into native iOS/Android shells. That's a
future step, not required now, and I can help with it when you're ready.

---

## Step 1 — Supabase (database + login) · required

1. Go to **supabase.com** → sign up (free) → **New project**. Pick any name, set a
   database password (save it somewhere), choose the region closest to you.
2. Wait ~2 min for it to provision.
3. Left sidebar → **SQL Editor** → **New query**. Open the file `supabase/schema.sql`
   from this project, copy ALL of it, paste it in, click **Run**. You should see
   "Success. No rows returned."
4. Left sidebar → **Project Settings** (gear) → **API**. Copy these two values:
   - **Project URL** → this is `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → this is `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key (scroll down) → this is `SUPABASE_SERVICE_ROLE_KEY`
5. Under **Authentication → Providers**, make sure **Email** is enabled (it is by
   default). This powers the magic-link sign-in.

---

## Step 2 — Anthropic (AI hints) · optional, add anytime

1. Go to **console.anthropic.com** → sign up → **API Keys** → create a key.
2. That key is `ANTHROPIC_API_KEY`.

---

## Step 3 — Stripe (payments) · optional, add when you want to charge

1. Go to **stripe.com** → sign up → stay in **Test mode** for now (toggle top-right).
2. **Products** → add three recurring prices; copy each price ID (`price_...`):
   - Pro Monthly — $4.99/month → `STRIPE_PRICE_PRO_MONTHLY`
   - Pro Yearly — $29.99/year → `STRIPE_PRICE_PRO_YEARLY`
   - School Yearly — $99/year → `STRIPE_PRICE_SCHOOL_YEARLY`
3. **Developers → API keys** → copy the **Secret key** → `STRIPE_SECRET_KEY`.
4. **Developers → Webhooks** → add endpoint `https://YOUR-VERCEL-URL/api/stripe/webhook`,
   listen for `checkout.session.completed` and `customer.subscription.*`. Copy the
   signing secret → `STRIPE_WEBHOOK_SECRET`. (Do this AFTER Step 4 gives you a URL.)

---

## Step 4 — Vercel (hosting) · required

1. Push this project to **GitHub**:
   - Create an empty repo at github.com/new (name it `sciverse`, keep it private).
   - In this folder, run the two commands GitHub shows you under
     "…or push an existing repository", which look like:
     ```
     git remote add origin https://github.com/YOUR-USERNAME/sciverse.git
     git branch -M main
     git push -u origin main
     ```
2. Go to **vercel.com** → sign up **with GitHub** (free) → **Add New → Project** →
   import your `sciverse` repo.
3. Before clicking Deploy, open **Environment Variables** and paste in the keys you
   collected. At minimum:
   ```
   NEXT_PUBLIC_SUPABASE_URL      = (from Step 1)
   NEXT_PUBLIC_SUPABASE_ANON_KEY = (from Step 1)
   SUPABASE_SERVICE_ROLE_KEY     = (from Step 1)
   NEXT_PUBLIC_APP_URL           = https://YOUR-PROJECT.vercel.app
   ```
   Add the Anthropic/Stripe ones too if you've done Steps 2–3.
4. Click **Deploy**. In ~2 minutes you get a live URL like
   `https://sciverse-xyz.vercel.app`. Open it — the hub loads and Cell Siege plays.
5. Go back and set `NEXT_PUBLIC_APP_URL` to that real URL, then redeploy once
   (Vercel → Deployments → ⋯ → Redeploy) so sign-in links point to the right place.

---

## Step 5 — Custom domain · optional (~₹800/yr)

Buy a domain (Namecheap, GoDaddy, Cloudflare), then in Vercel → your project →
**Settings → Domains** → add it and follow the DNS instructions Vercel gives you.

---

### Sanity check once live
- Hub loads, four portal cards show.
- Click **Cell Siege** → the game board appears and you can place cells and start a wave.
- Click **Sign in**, enter your email, click the magic link → you're logged in, and
  winning a level now saves XP (check the **Profile** page).
