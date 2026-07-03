import type { CapacitorConfig } from "@capacitor/cli";

// SciVerse ships as a native shell (Capacitor) around the deployed web app.
// Because the app uses server-side rendering, auth, and webhooks, the native
// app LOADS your live Vercel site rather than bundling static files.
//
// ⚠️ After deploying to Vercel, replace the server.url below with your real URL,
// then run `npm run cap:sync`.
const config: CapacitorConfig = {
  appId: "com.sciverse.app",
  appName: "SciVerse",
  webDir: "mobile-shell",
  backgroundColor: "#070B14",
  server: {
    url: "https://REPLACE-WITH-YOUR-VERCEL-URL.vercel.app",
    androidScheme: "https",
    iosScheme: "https",
  },
  plugins: {
    SplashScreen: {
      backgroundColor: "#070B14",
      showSpinner: false,
      launchAutoHide: true,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#070B14",
    },
  },
};

export default config;
