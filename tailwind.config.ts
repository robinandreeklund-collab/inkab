import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Grafit tonad mot stålblått: text, ytor och linjer ur samma skala.
        ink: "#17202a",
        subtle: "#4a5561",
        paper: "#f3f4f5",
        surface: "#ffffff",
        // En accent, och den används sparsamt: valt steg, val och huvudknapp.
        accent: "#2f5f8a",
        accentdeep: "#1f4467",
        wash: "#e8edf2",
        info: "#eef3f8",
        steel: "#1d2d3d",
        lacquer: "#3d566e",
        divider: "#dfe2e6",
        muted: "#6b7580",
        ok: "#2f7a4b",
        // Fel och varning ska gå att skilja åt med en blick: röd mot gul.
        // Förut var båda mörkt brunröda och gick bara att skilja på i offerten.
        warn: "#b45309",
        warnfill: "#f2a900",
        warnbg: "#fff7e0",
        danger: "#c8102e",
        dangerbg: "#fdecee",
      },
      borderRadius: {
        DEFAULT: "6px",
        md: "8px",
        lg: "10px",
      },
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.2, 0, 0, 1)",
      },
      transitionDuration: {
        DEFAULT: "175ms",
      },
      fontFamily: {
        sans: ["var(--font-barlow)", "system-ui", "sans-serif"],
        cond: ["var(--font-barlow-cond)", "var(--font-barlow)", "sans-serif"],
        mono: ["var(--font-plex-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
