"use client";

import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";

export type PixelButtonVariant = "gold" | "velvet" | "cream" | "crimson";
export type PixelButtonSize = "sm" | "md" | "lg";

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: PixelButtonVariant;
  size?: PixelButtonSize;
  fullWidth?: boolean;
}

const BUTTON_VARIANTS: Record<
  PixelButtonVariant,
  { classes: string; vars: CSSProperties }
> = {
  gold: {
    classes: "bg-gold text-ink font-pixel",
    vars: {
      "--px-border": "#FFE49E",
      "--px-border-lo": "#9E7B22",
      "--px-depth": "#695012",
      "--px-hi": "rgba(255, 255, 255, 0.42)",
      "--px-lo": "rgba(158, 123, 34, 0.35)",
    } as CSSProperties,
  },
  velvet: {
    classes: "bg-velvet text-cream font-pixel",
    vars: {
      "--px-border": "#F4C95D",
      "--px-border-lo": "#9E7B22",
      "--px-depth": "#061712",
      "--px-hi": "rgba(255, 228, 158, 0.14)",
      "--px-lo": "rgba(10, 34, 27, 0.55)",
    } as CSSProperties,
  },
  cream: {
    classes: "bg-cream text-ink font-pixel",
    vars: {
      "--px-border": "#F4C95D",
      "--px-border-lo": "#9E7B22",
      "--px-depth": "#0E2B22",
      "--px-hi": "rgba(255, 255, 255, 0.75)",
      "--px-lo": "rgba(163, 194, 183, 0.35)",
    } as CSSProperties,
  },
  crimson: {
    classes: "bg-crimson text-cream font-pixel",
    vars: {
      "--px-border": "#FAF6EE",
      "--px-border-lo": "#9E2B39",
      "--px-depth": "#6E1824",
      "--px-hi": "rgba(255, 255, 255, 0.26)",
      "--px-lo": "rgba(105, 20, 30, 0.42)",
    } as CSSProperties,
  },
};

const SIZE_CLASSES: Record<PixelButtonSize, string> = {
  sm: "px-2.5 py-2 text-[9px] leading-tight tracking-wide",
  md: "px-4 py-3 text-[10px] sm:text-[11px] leading-snug tracking-wide",
  lg: "px-4 py-3.5 text-[11px] sm:text-xs leading-relaxed tracking-wide",
};

export function PixelButton({
  children,
  variant = "gold",
  size = "md",
  fullWidth = false,
  className = "",
  type = "button",
  style,
  ...props
}: PixelButtonProps) {
  const v = BUTTON_VARIANTS[variant];

  return (
    <button
      type={type}
      style={{ ...v.vars, ...style }}
      className={`pixel-btn inline-flex items-center justify-center gap-2 uppercase ${v.classes} ${SIZE_CLASSES[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
