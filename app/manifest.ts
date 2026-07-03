import type { MetadataRoute } from "next";

// PWA manifest — lets players install SciVerse to their phone home screen
// and run it full-screen (no browser chrome), like a native app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SciVerse — Learn science by playing it",
    short_name: "SciVerse",
    description: "Four science games, one platform. Immunology, neuroscience, evolution, and chemistry.",
    start_url: "/",
    display: "standalone",
    background_color: "#070B14",
    theme_color: "#070B14",
    orientation: "portrait-primary",
    categories: ["education", "games"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
