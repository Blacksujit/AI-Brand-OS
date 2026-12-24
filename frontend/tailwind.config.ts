import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

/** A theme colour from globals.css, which holds whole colours; this keeps opacity classes such as `bg-primary/90` working. */
function token(name: string): string {
  return `color-mix(in oklab, var(${name}) calc(<alpha-value> * 100%), transparent)`;
}

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./features/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      // Two columns on the journey screens (DESIGN.md "Layout"). Same width as features/layout/useDesk.ts.
      screens: { desk: "1200px" },
      colors: {
        border: token("--border"),
        input: token("--input"),
        ring: token("--ring"),
        background: token("--background"),
        foreground: token("--foreground"),
        primary: {
          DEFAULT: token("--primary"),
          foreground: token("--primary-foreground"),
        },
        secondary: {
          DEFAULT: token("--secondary"),
          foreground: token("--secondary-foreground"),
        },
        destructive: {
          DEFAULT: token("--destructive"),
          foreground: token("--destructive-foreground"),
        },
        muted: {
          DEFAULT: token("--muted"),
          foreground: token("--muted-foreground"),
        },
        accent: {
          DEFAULT: token("--accent"),
          foreground: token("--accent-foreground"),
        },
        popover: {
          DEFAULT: token("--popover"),
          foreground: token("--popover-foreground"),
        },
        card: {
          DEFAULT: token("--card"),
          foreground: token("--card-foreground"),
        },
        sidebar: {
          DEFAULT: token("--sidebar-background"),
          foreground: token("--sidebar-foreground"),
          primary: token("--sidebar-primary"),
          "primary-foreground": token("--sidebar-primary-foreground"),
          accent: token("--sidebar-accent"),
          "accent-foreground": token("--sidebar-accent-foreground"),
          border: token("--sidebar-border"),
          ring: token("--sidebar-ring"),
        },
        "signal-orange": {
          DEFAULT: "#CF4500",
          light: "#F37338",
        },
        "canvas-cream": {
          DEFAULT: "#F3F0EE",
          lifted: "#FCFBFA",
        },
        "ink-black": {
          DEFAULT: "#141413",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        pill: "999px",
        stadium: "40px",
        circle: "50%",
      },
      boxShadow: {
        "mc-1": "0px 4px 24px 0px rgba(0, 0, 0, 0.04)",
        "mc-2": "0px 24px 48px 0px rgba(0, 0, 0, 0.08)",
      },
      letterSpacing: {
        "mc-heading": "-0.02em",
        "mc-body": "-0.01em",
      },
      fontWeight: {
        "mc-body": "450",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "0.875rem" }],
      },
    },
  },
  plugins: [animate],
};

export default config;
