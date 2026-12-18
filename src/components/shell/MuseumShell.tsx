"use client";

import type { ReactNode } from "react";
import { TopBar } from "./TopBar";
import { PixelToast } from "@/components/ui/PixelToast";
import { useFullscreen } from "@/hooks/useFullscreen";

interface MuseumShellProps {
  children: ReactNode;
  streak?: number;
  isMuted?: boolean;
  onToggleMute?: () => void;
  externalToast?: string | null;
  onDismissExternalToast?: () => void;
  telemetrySlot?: ReactNode;
}

export function MuseumShell({
  children,
  streak = 0,
  isMuted = false,
  onToggleMute = () => {},
  externalToast,
  onDismissExternalToast,
  telemetrySlot,
}: MuseumShellProps) {
  const { isFullscreen, toggleFullscreen, toastMessage, dismissToast } =
    useFullscreen();

  const activeToast = toastMessage ?? externalToast ?? null;
  const handleDismiss = toastMessage ? dismissToast : onDismissExternalToast;

  return (
    <div className="forger-shell select-none gallery-backdrop h-[100dvh] w-full overflow-hidden flex items-center justify-center sm:p-4">
      {/* Centered Museum Frame on desktop; locked full viewport on mobile */}
      <div className="relative flex h-full w-full flex-col bg-velvet museum-spotlight sm:h-[min(860px,calc(100dvh-2rem))] sm:max-w-[440px] sm:pixel-box">
        <TopBar
          streak={streak}
          isMuted={isMuted}
          onToggleMute={onToggleMute}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
        />

        <main className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
          {children}
        </main>
      </div>

      {telemetrySlot}

      <PixelToast message={activeToast} onDismiss={handleDismiss} />
    </div>
  );
}
