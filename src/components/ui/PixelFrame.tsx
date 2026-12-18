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
    bg: "bg-velvet",
    text: "text-cream",
    vars: {
      "--px-border": "#d4af37",
      "--px-hi": "rgba(244, 235, 217, 0.12)",
      "--px-lo": "rgba(0, 0, 0, 0.45)",
      "--px-drop": "rgba(0, 0, 0, 0.55)",
    } as CSSProperties,
    rivet: "bg-gold",
  },
  dark: {
    bg: "bg-velvet-deep",
    text: "text-cream",
    vars: {
      "--px-border": "#6e5a22",
      "--px-hi": "rgba(212, 175, 55, 0.08)",
      "--px-lo": "rgba(0, 0, 0, 0.5)",
      "--px-drop": "rgba(0, 0, 0, 0.4)",
    } as CSSProperties,
    rivet: "bg-gold-dim",
  },
  cream: {
    bg: "bg-cream",
    text: "text-ink",
    vars: {
      "--px-border": "#d4af37",
      "--px-hi": "rgba(255, 255, 255, 0.65)",
      "--px-lo": "rgba(130, 108, 72, 0.35)",
      "--px-drop": "rgba(0, 0, 0, 0.5)",
    } as CSSProperties,
    rivet: "bg-gold-dim",
  },
  gold: {
    bg: "bg-gold",
    text: "text-ink",
    vars: {
      "--px-border": "#f4ebd9",
      "--px-hi": "rgba(255, 255, 255, 0.45)",
      "--px-lo": "rgba(104, 78, 14, 0.45)",
      "--px-drop": "rgba(0, 0, 0, 0.5)",
    } as CSSProperties,
    rivet: "bg-ink",
  },
  crimson: {
    bg: "bg-crimson",
    text: "text-cream",
    vars: {
      "--px-border": "#f4ebd9",
      "--px-hi": "rgba(255, 255, 255, 0.25)",
      "--px-lo": "rgba(80, 12, 12, 0.45)",
      "--px-drop": "rgba(0, 0, 0, 0.5)",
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
            className={`pointer-events-none absolute top-1.5 left-1.5 h-1 w-1 ${style.rivet} opacity-80`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1.5 right-1.5 h-1 w-1 ${style.rivet} opacity-80`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-1.5 left-1.5 h-1 w-1 ${style.rivet} opacity-80`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-1.5 right-1.5 h-1 w-1 ${style.rivet} opacity-80`}
          />
        </>
      )}
      {children}
    </div>
  );
}
