import type { CSSProperties, ReactNode } from "react";

export type PixelFrameVariant = "velvet" | "cream" | "gold" | "crimson" | "dark";

interface PixelFrameProps {
  children: ReactNode;
  variant?: PixelFrameVariant;
  compact?: boolean;
  corners?: boolean;
  className?: string;
}

const VARIANT_STYLES: Record<
  PixelFrameVariant,
  { bg: string; text: string; vars: CSSProperties; rivet: string }
> = {
  velvet: {
    bg: "bg-velvet border border-felt-border",
    text: "text-cream",
    vars: {
      "--px-border": "#F4C95D",
      "--px-border-lo": "#9E7B22",
      "--px-hi": "rgba(255, 228, 158, 0.14)",
      "--px-lo": "rgba(10, 34, 27, 0.55)",
      "--px-drop": "rgba(4, 15, 12, 0.65)",
    } as CSSProperties,
    rivet: "bg-gold",
  },
  dark: {
    bg: "bg-velvet-deep border border-felt-border",
    text: "text-cream",
    vars: {
      "--px-border": "#1E5241",
      "--px-border-lo": "#0A221B",
      "--px-hi": "rgba(244, 201, 93, 0.08)",
      "--px-lo": "rgba(4, 15, 12, 0.55)",
      "--px-drop": "rgba(4, 15, 12, 0.5)",
    } as CSSProperties,
    rivet: "bg-gold-dim",
  },
  cream: {
    bg: "bg-cream",
    text: "text-ink",
    vars: {
      "--px-border": "#F4C95D",
      "--px-border-lo": "#9E7B22",
      "--px-hi": "rgba(255, 255, 255, 0.75)",
      "--px-lo": "rgba(158, 123, 34, 0.28)",
      "--px-drop": "rgba(4, 15, 12, 0.55)",
    } as CSSProperties,
    rivet: "bg-gold-dim",
  },
  gold: {
    bg: "bg-gold",
    text: "text-ink",
    vars: {
      "--px-border": "#FFE49E",
      "--px-border-lo": "#9E7B22",
      "--px-hi": "rgba(255, 255, 255, 0.45)",
      "--px-lo": "rgba(158, 123, 34, 0.45)",
      "--px-drop": "rgba(4, 15, 12, 0.55)",
    } as CSSProperties,
    rivet: "bg-ink",
  },
  crimson: {
    bg: "bg-crimson",
    text: "text-cream",
    vars: {
      "--px-border": "#FAF6EE",
      "--px-border-lo": "#9E2B39",
      "--px-hi": "rgba(255, 255, 255, 0.25)",
      "--px-lo": "rgba(95, 20, 30, 0.45)",
      "--px-drop": "rgba(4, 15, 12, 0.55)",
    } as CSSProperties,
    rivet: "bg-cream",
  },
};

export function PixelFrame({
  children,
  variant = "velvet",
  compact = false,
  corners = false,
  className = "",
}: PixelFrameProps) {
  const style = VARIANT_STYLES[variant];

  return (
    <div
      style={style.vars}
      className={`${compact ? "pixel-box-sm" : "pixel-box"} ${style.bg} ${style.text} ${className}`}
    >
      {corners && (
        <>
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1.5 left-1.5 h-1 w-1 ${style.rivet} opacity-85`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1.5 right-1.5 h-1 w-1 ${style.rivet} opacity-85`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-1.5 left-1.5 h-1 w-1 ${style.rivet} opacity-85`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-1.5 right-1.5 h-1 w-1 ${style.rivet} opacity-85`}
          />
        </>
      )}
      {children}
    </div>
  );
}
