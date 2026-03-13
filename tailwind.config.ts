import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ["'Space Mono'", "monospace"],
        sans: ["'DM Sans'", "sans-serif"],
      },
      colors: {
        bg:      "#0a0c12",
        surface: "#12151f",
        surf2:   "#181c2a",
        surf3:   "#1e2336",
        border:  "#252d48",
        bdr2:    "#334060",
        accent:  "#00e5ff",
        acc2:    "#00b8cc",
        green:   "#00ff88",
        red:     "#ff4466",
        yellow:  "#ffcc00",
        purple:  "#9955ff",
        dim:     "#8892b0",
        mute:    "#3d4a6a",
      },
      animation: {
        pulse: "pulse 1s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
