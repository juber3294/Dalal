import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0f172a",
        field: "#f8fafc",
        leaf: "#16a34a",
        spice: "#ea580c",
        sky: "#2563eb",
        paper: "#ffffff",
        line: "#e2e8f0",
        soil: "#64748b"
      },
      boxShadow: {
        panel: "0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px rgba(15, 23, 42, 0.06)",
        command: "0 18px 44px rgba(22, 163, 74, 0.16)"
      }
    }
  },
  plugins: []
} satisfies Config;
