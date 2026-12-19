import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      colors: {
        bg: "rgb(var(--skin-bg) / <alpha-value>)",
        surface: "rgb(var(--skin-surface) / <alpha-value>)",
        "surface-elevated": "rgb(var(--skin-surface-elevated) / <alpha-value>)",
        border: "rgb(var(--skin-border) / <alpha-value>)",
        ink: "rgb(var(--skin-ink) / <alpha-value>)",
        muted: "rgb(var(--skin-muted) / <alpha-value>)",
        accent: "rgb(var(--skin-accent) / <alpha-value>)",
        "accent-ink": "rgb(var(--skin-accent-ink) / <alpha-value>)",
        veg: "#1B8A4B",
        nonveg: "#C83E37",
      },
      boxShadow: {
        glow: "0 12px 36px -12px rgb(var(--skin-accent) / 0.35)",
        sheet: "0 -16px 48px rgba(0, 0, 0, 0.45)",
      },
      keyframes: {
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        shimmer: "shimmer 1.6s infinite",
      },
    },
  },
  plugins: [],
};

export default config;
