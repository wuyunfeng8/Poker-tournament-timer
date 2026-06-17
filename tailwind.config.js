/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      fontSize: {
        "timer": ["clamp(5rem, 18vw, 16rem)", "0.9"],
      },
      keyframes: {
        "flow": {
          "0%": { backgroundPosition: "0% 50%" },
          "100%": { backgroundPosition: "200% 50%" },
        },
        "pulse-red": {
          "0%, 100%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.04)", opacity: "0.85" },
        },
      },
      animation: {
        "flow": "flow 2s linear infinite",
        "pulse-red": "pulse-red 1s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
