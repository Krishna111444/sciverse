# Putting SciVerse in the App Store & Google Play

This guide gets SciVerse onto phones as an **installable app store app**. Read the
"Reality check" first — it saves you money and frustration.

---

## Reality check (please read)

SciVerse is a **web app**. To be in the stores it gets wrapped in a thin **native
shell** that loads your live website. Three things are true no matter which tool you use:

1. **You must deploy to Vercel first** (see `DEPLOY.md`). The app loads your live URL,
   so the site has to exist online. **Do that before anything here.**
2. **Store accounts cost money and are tied to you:**
   - **Google Play:** one-time **$25**.
   - **Apple App Store:** **$99 / year**.
3. **Building the app files needs the right computer:**
   - **Android:** Windows/Mac/Linux with **Android Studio** installed.
   - **iOS:** a **Mac with Xcode**. There is no way around this — Apple only allows iOS
     builds on macOS. If you don't have a Mac, use a Mac in the cloud (e.g. MacinCloud)
     or a friend's Mac, or skip iOS for now and ship Android first.

**Also important — App Store review:** Apple sometimes rejects apps that are "just a
website in a wrapper" (their Guideline 4.2). Google Play is much more permissive. Your
best odds: ship **Android first** (easier + cheaper), and for iOS make sure the app feels
native (it already has a splash screen, status-bar theming, home-screen icon, and
full-screen play). More on this at the bottom.

---

## You have two routes. Pick one.

### 🟢 Route A — PWABuilder (easiest, recommended to start)

Because SciVerse is already a PWA (installable web app), **PWABuilder** (a free Microsoft
tool) can generate ready-to-submit store packages from your live URL with a wizard — no
coding.

1. Deploy to Vercel (`DEPLOY.md`) so you have a live URL.
2. On your phone, confirm it installs: open the URL in Chrome/Safari → menu → **Add to
   Home Screen**. It should open full-screen with the SciVerse icon. (This alone already
   lets anyone "install and play" — before any store.)
3. Go to **https://www.pwabuilder.com**, paste your live URL, click **Start**.
4. It scores your PWA and offers **Android** and **iOS** packages:
   - **Android package** → a `.aab`/`.apk` you upload to Google Play.
   - **iOS package** → an Xcode project you open on a Mac and submit.
5. Follow PWABuilder's per-store instructions (it walks you through signing + upload).

This is the fastest path from "live website" to "store app" for a beginner. Try it first.

### 🔵 Route B — Capacitor (already set up in this repo, more native control)

I've configured Capacitor in this project. Use this if you want a real native project you
control (custom native code, plugins, push notifications later).

**One-time prep after deploying to Vercel:**
1. Open `capacitor.config.ts` and replace the `server.url` value
   (`https://REPLACE-WITH-YOUR-VERCEL-URL.vercel.app`) with **your real Vercel URL**.
2. Generate the native projects:
   ```bash
   npm run cap:add:android      # creates the android/ project
   npm run cap:add:ios          # creates the ios/ project (Mac only)
   npm run cap:sync             # applies your config to them
   ```

**Android → Google Play:**
1. Install **Android Studio** (free): developer.android.com/studio
2. `npm run cap:android` opens the project in Android Studio.
3. In Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle**,
   create a signing key when prompted (keep it safe — you need it for every update).
4. Create a **Google Play Console** account ($25 one-time): play.google.com/console
5. **Create app → upload your `.aab` → fill store listing (icon, screenshots,
   description) → submit for review.** Review usually takes a few days.

**iOS → App Store (Mac required):**
1. On a Mac, install **Xcode** (free, from the Mac App Store).
2. `npm run cap:ios` opens the project in Xcode.
3. Enroll in the **Apple Developer Program** ($99/year): developer.apple.com/programs
4. In Xcode: set your Team + a unique Bundle ID (e.g. `com.sciverse.app`), then
   **Product → Archive → Distribute App → App Store Connect**.
5. In **App Store Connect** (appstoreconnect.apple.com): fill the listing + screenshots
   and **Submit for Review**.

**Updating the app later:** since the shell loads your live site, most changes (new
levels, fixes, visuals) go live the moment you push to Vercel — **no new store submission
needed**. You only re-submit to the stores when you change the native shell itself (icon,
name, native plugins).

---

## What's already done for you in this repo

- Capacitor installed and configured (`capacitor.config.ts`).
- App id `com.sciverse.app`, name **SciVerse**, dark theme, splash screen, status-bar
  styling — all set for a native feel.
- A branded loading/offline screen (`mobile-shell/index.html`).
- npm scripts: `cap:add:android`, `cap:add:ios`, `cap:sync`, `cap:android`, `cap:ios`.
- The web app is already a responsive, installable PWA with touch controls.

## Recommended order for a beginner

1. **Deploy to Vercel** (`DEPLOY.md`) — free, ~15 min. Now anyone can play in a browser
   and "Add to Home Screen."
2. **Try Route A (PWABuilder)** for Google Play — cheapest, no Mac needed.
3. Add **iOS** later via Route A or B when you have a Mac and the $99 account.

Ship Android first. It's the fastest real "app store app," and you can add iOS once
you've got users.
