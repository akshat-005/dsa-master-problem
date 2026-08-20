import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica", "Arial", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      colors: {
        ink: { DEFAULT: "#12141c", soft: "#2a2f3d", faint: "#6b7280" },
        paper: { DEFAULT: "#f7f6f3", card: "#ffffff", line: "#e7e5e0" },
        signal: { DEFAULT: "#4f46e5", soft: "#eef2ff" },
        easy: { DEFAULT: "#0f7b3f", bg: "#dcf5e6" },
        med: { DEFAULT: "#9a6700", bg: "#fbf0cf" },
        hard: { DEFAULT: "#b42318", bg: "#fde3e0" },
      },
    },
  },
  plugins: [],
};
export default config;
