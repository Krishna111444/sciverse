import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        void: "#070B14",
        panel: "#0E1526",
        "panel-edge": "#1C2740",
        bio: "#34D399",      // Cell Siege
        neuro: "#818CF8",    // NeuroQuest
        evo: "#FBBF24",      // EvoLab
        atom: "#F472B6",     // Atom Dash
        danger: "#F87171",
      },
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        body: ["system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
