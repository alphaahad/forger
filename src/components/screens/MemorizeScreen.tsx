"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Artwork } from "@/data/artworks";
import type { GameMode, PeekTelemetry } from "@/types/game";
import { soundEngine } from "@/lib/sound";
import { PixelFrame } from "@/components/ui/PixelFrame";
import { PixelButton } from "@/components/ui/PixelButton";

interface MemorizeScreenProps {
  artwork: Artwork;
  mode: GameMode;
  roundIndex: number;
  totalRounds: number;
  peekAllocatedSec: number;
  onComplete: (telemetry: PeekTelemetry) => void;
}

export function MemorizeScreen({
  artwork,
  mode,
  roundIndex,
  totalRounds,
  peekAllocatedSec,
  onComplete,
}: MemorizeScreenProps) {
  const allocatedMs = peekAllocatedSec * 1000;
  const [remainingMs, setRemainingMs] = useState(allocatedMs);
  const [curtainSnapping, setCurtainSnapping] = useState(false);

  const startedAtRef = useRef<number>(0);
  const triggeredRef = useRef<boolean>(false);
  const snapTimeoutRef = useRef<number | null>(null);
  const lastPipSecRef = useRef<number>(peekAllocatedSec + 1);

  const finishPeek = useCallback(
    (skipped: boolean) => {
      if (triggeredRef.current) return;
      triggeredRef.current = true;

      const elapsed = startedAtRef.current
        ? Math.min(allocatedMs, Math.round(performance.now() - startedAtRef.current))
        : allocatedMs;

      const telemetry: PeekTelemetry = {
        peekAllocatedSec,
        peekActualMs: skipped ? elapsed : allocatedMs,
        peekSkipped: skipped,
      };

      setRemainingMs(0);
      setCurtainSnapping(true);
      soundEngine.playCurtainSnap();

      snapTimeoutRef.current = window.setTimeout(() => {
        onComplete(telemetry);
      }, 340);
    },
    [allocatedMs, peekAllocatedSec, onComplete]
  );

  useEffect(() => {
    startedAtRef.current = performance.now();
    triggeredRef.current = false;
    lastPipSecRef.current = peekAllocatedSec + 1;
    setRemainingMs(allocatedMs);
    setCurtainSnapping(false);

    // Initial pip on peek start
    soundEngine.playPeekPip(peekAllocatedSec);
    lastPipSecRef.current = peekAllocatedSec;

    const interval = window.setInterval(() => {
      if (triggeredRef.current) return;
      const elapsed = performance.now() - startedAtRef.current;
      const left = Math.max(0, allocatedMs - elapsed);
      setRemainingMs(left);

      const sec = Math.ceil(left / 1000);
      if (sec > 0 && sec < lastPipSecRef.current) {
        lastPipSecRef.current = sec;
        soundEngine.playPeekPip(sec);
      }

      if (left <= 0) {
        finishPeek(false);
      }
    }, 50);

    return () => {
      window.clearInterval(interval);
      if (snapTimeoutRef.current !== null) {
        window.clearTimeout(snapTimeoutRef.current);
      }
    };
  }, [allocatedMs, artwork.id, finishPeek, peekAllocatedSec]);

  const secondsLeft = Math.max(0, Math.ceil(remainingMs / 1000));
  const progressPct = Math.max(0, Math.min(100, (remainingMs / allocatedMs) * 100));

  const roundLabel =
    mode === "daily"
      ? `ROUND ${roundIndex + 1} OF ${totalRounds} — ${artwork.difficulty.toUpperCase()}`
      : mode === "rematch"
        ? `REMATCH — ${artwork.difficulty.toUpperCase()}`
        : `ARCHIVE HEIST — ${artwork.difficulty.toUpperCase()}`;

  return (
    <div className="flex h-full flex-col justify-between gap-3 px-4 py-3 overflow-hidden">
      {/* Top Round Header & Memorize Banner */}
      <div className="shrink-0 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`px-2 py-1 font-pixel text-[8px] sm:text-[9px] uppercase tracking-wider shadow-[2px_2px_0_0_#000] shrink-0 ${
              artwork.difficulty === "Boss"
                ? "bg-crimson text-cream"
                : "bg-gold text-ink"
            }`}
          >
            {roundLabel}
          </span>
          <span className="font-mono text-[11px] font-bold text-cream/85 whitespace-nowrap">
            {artwork.shortTitle}
          </span>
        </div>

        {/* Crisp Memorize Banner */}
        <PixelFrame
          variant={secondsLeft <= 2 ? "crimson" : "gold"}
          compact
          className="px-3 py-1.5 text-center"
        >
          <p className="font-pixel text-[9px] sm:text-[10px] tracking-wide uppercase">
            {curtainSnapping
              ? "CURTAIN DROPPED — FORGE IT!"
              : `MEMORIZE THIS ZONE — ${secondsLeft}s`}
          </p>
        </PixelFrame>

        {/* Draining Peek Bar */}
        <div className="h-2 w-full bg-velvet-deep border-2 border-gold-dim overflow-hidden">
          <div
            className={`h-full transition-[width] duration-75 ease-linear ${
              secondsLeft <= 2 ? "bg-crimson" : "bg-gold-bright"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Center: Full Uncropped Framed 16-Bit Masterpiece with Pulsing Target Zone */}
      <div className="flex-1 min-h-0 flex items-center justify-center py-1">
        <PixelFrame
          variant="velvet"
          corners
          className="p-2 bg-velvet-deep max-h-full flex items-center justify-center"
        >
          <div className="relative inline-block border-2 border-gold-dim bg-gallery overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={artwork.imagePath}
              alt={artwork.title}
              draggable={false}
              className="pixel-art-pop block max-h-[calc(100dvh-285px)] sm:max-h-[450px] w-auto max-w-full object-contain select-none"
            />

            {/* Pulsing Antique-Gold Dashed Target Zone */}
            {!curtainSnapping && (
              <div
                aria-label="Memorize target zone"
                style={{
                  left: `${artwork.mask.x}%`,
                  top: `${artwork.mask.y}%`,
                  width: `${artwork.mask.width}%`,
                  height: `${artwork.mask.height}%`,
                }}
                className="mask-pulse-gold pointer-events-none absolute border-2 border-dashed border-gold-bright"
              />
            )}

            {/* Pixel Velvet Curtain Snapping Over the Exact Mask Region */}
            {curtainSnapping && (
              <div
                aria-hidden="true"
                style={{
                  left: `${artwork.mask.x}%`,
                  top: `${artwork.mask.y}%`,
                  width: `${artwork.mask.width}%`,
                  height: `${artwork.mask.height}%`,
                }}
                className="pointer-events-none absolute border-2 border-dashed border-gold-bright cutout-checkerboard overflow-hidden"
              >
                <div className="curtain-snap h-full w-full bg-velvet-crimson/95 border-b-2 border-gold-bright" />
              </div>
            )}
          </div>
        </PixelFrame>
      </div>

      {/* Bottom Plaque & Skip Control */}
      <div className="shrink-0 flex flex-col gap-2 pb-1">
        <p className="text-center font-mono text-[11px] text-cream/75">
          {artwork.artist} ({artwork.year}) — Study the highlighted cutout
        </p>

        <PixelButton
          variant="velvet"
          size="md"
          fullWidth
          disabled={curtainSnapping}
          onClick={() => finishPeek(true)}
        >
          [ DRAW NOW ]
        </PixelButton>
      </div>
    </div>
  );
}
