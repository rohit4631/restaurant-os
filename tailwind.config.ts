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
        brand: {
          50: "#f0fdf6",
          100: "#dcfce9",
          200: "#bbf7d2",
          300: "#86efad",
          400: "#4ade82",
          500: "#16a36a",
          600: "#167c5a", // Primary specified in prompt: #167C5A
          700: "#126449",
          800: "#114f3b",
          900: "#0f4232",
        },
        gold: {
          50: "#fbf8ef",
          100: "#f6eed9",
          200: "#eedbb2",
          300: "#e3c285",
          400: "#d6a85f", // Secondary specified in prompt: #D6A85F
          500: "#c79344",
          600: "#af7936",
          700: "#8c5b2e",
        },
        surface: "#F8FAF9",
        charcoal: "#17231E",
        muted: "#7A8580",
        borderline: "#E8EEEA"
      },
    },
  },
  plugins: [],
};
export default config;
