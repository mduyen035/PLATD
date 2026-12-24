import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        chocolate: {
          DEFAULT: "#3B2314",
          dark: "#26150B",
          light: "#543420",
        },
        champagne: {
          DEFAULT: "#D8C3A5",
          light: "#EFE5D8",
          muted: "#C4A882",
        },
        ivory: {
          DEFAULT: "#FAF8F5",
          warm: "#F5EFE6",
          pure: "#FFFFFF",
        },
        gold: {
          DEFAULT: "#B08D57",
          light: "#C9A96E",
        },
      },
      fontFamily: {
        serif: ["'Playfair Display'", "Georgia", "serif"],
        sans: ["'Be Vietnam Pro'", "'Segoe UI'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
