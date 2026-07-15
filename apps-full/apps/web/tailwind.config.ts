import type { Config } from "tailwindcss";

/**
 * Design tokens — "Modern Fintech" direction
 *
 * Semantic names (ink, field, leaf, spice, sky, paper, line, soil) are kept
 * so every existing className continues to work — only the values change.
 *
 *   ink    → near-black indigo (primary text, dark surfaces)
 *   field  → cool off-white app background
 *   paper  → pure surface for cards / sheets
 *   line   → hairline borders
 *   soil   → muted secondary text / inactive icons
 *   leaf   → indigo primary (was agri-green) — CTAs, active nav, focus
 *   spice  → warm amber (was orange) — alerts, rush mode
 *   sky    → soft indigo tint
 *   accent → lime — hero moments, brand mark, high-signal chips
 */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0A0F2C",
        "ink-2": "#111838",
        "ink-3": "#1B2350",
        field: "#F5F6FA",
        paper: "#FFFFFF",
        line: "#E4E7F1",
        soil: "#5A6382",
        leaf: "#4F46E5",
        "leaf-glow": "#6366F1",
        "leaf-soft": "#EEF0FF",
        spice: "#F59E0B",
        "spice-soft": "#FEF3C7",
        sky: "#3B4CCA",
        accent: "#C6F24E",
        "accent-ink": "#0A0F2C",
        success: "#10B981",
        danger: "#F43F5E"
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      letterSpacing: {
        tightest: "-0.035em"
      },
      borderRadius: {
        xl: "0.9rem",
        "2xl": "1.15rem",
        "3xl": "1.5rem"
      },
      boxShadow: {
        panel:
          "0 1px 0 rgba(10, 15, 44, 0.04), 0 1px 2px rgba(10, 15, 44, 0.05), 0 12px 32px -12px rgba(10, 15, 44, 0.10)",
        command:
          "0 12px 30px -10px rgba(79, 70, 229, 0.45), 0 4px 10px -2px rgba(79, 70, 229, 0.25)",
        glow:
          "0 0 0 1px rgba(198, 242, 78, 0.35), 0 12px 40px -8px rgba(198, 242, 78, 0.35)",
        ring: "0 0 0 4px rgba(79, 70, 229, 0.15)"
      },
      backgroundImage: {
        "grad-primary":
          "linear-gradient(135deg, #4F46E5 0%, #6366F1 55%, #818CF8 100%)",
        "grad-hero":
          "radial-gradient(1200px 600px at 10% -10%, rgba(99,102,241,0.35), transparent 60%), radial-gradient(900px 500px at 110% 10%, rgba(198,242,78,0.18), transparent 55%), linear-gradient(180deg, #0A0F2C 0%, #0A0F2C 100%)",
        "grad-accent":
          "linear-gradient(135deg, #C6F24E 0%, #E4FF7A 100%)"
      }
    }
  },
  plugins: []
} satisfies Config;
