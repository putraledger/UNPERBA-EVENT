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
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      colors: {
        canvas: {
          base: "#F4F7F5",
        },
        unperba: {
          emerald: "#15803D",
          hover: "#166534",
          deep: "#0F5132",
          pine: "#093821",
          mint: "#DCFCE7",
          border: "#BBF7D0",
          highlight: "#86EFAC",
          gold: "#D97706",
          goldSoft: "#FEF3C7",
        },
      },
      boxShadow: {
        "liquid-glass":
          "0 16px 36px -12px rgba(15, 81, 50, 0.11), 0 2px 8px -2px rgba(15, 23, 42, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.95)",
        "hero-pass":
          "0 28px 54px -18px rgba(15, 81, 50, 0.16), 0 4px 16px -2px rgba(0, 0, 0, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.98)",
        "capsule-active":
          "0 4px 14px -2px rgba(21, 128, 61, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.8)",
      },
    },
  },
  plugins: [],
};

export default config;
