"use client";

import { PixelFrame } from "./PixelFrame";

interface PixelToastProps {
  message: string | null;
  onDismiss?: () => void;
}

export function PixelToast({ message, onDismiss }: PixelToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-auto fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
    >
      <div className="max-w-[380px] w-full">
        <PixelFrame variant="cream" compact className="px-3.5 py-2.5">
          <div className="flex items-start justify-between gap-3">
            <p className="font-mono text-xs font-bold leading-snug text-ink">
              {message}
            </p>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss notification"
                className="font-pixel text-[9px] text-crimson hover:opacity-80 shrink-0 pt-0.5 cursor-pointer"
              >
                [X]
              </button>
            )}
          </div>
        </PixelFrame>
      </div>
    </div>
  );
}
