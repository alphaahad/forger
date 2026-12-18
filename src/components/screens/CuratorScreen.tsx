"use client";

import { useEffect, useRef, useState } from "react";
import type { AppraisalResponse, RoundSubmission } from "@/types/game";
import { getLocalSessionScores } from "@/lib/storage";
import { soundEngine } from "@/lib/sound";
import { PixelFrame } from "@/components/ui/PixelFrame";

const STATUS_LINES = [
  "CHECKING BRUSHWORK...",
  "CALLING SOTHEBY'S...",
  "ALERTING INTERPOL...",
  "CARBON-DATING PIGMENTS...",
];

const MIN_THEATRICAL_HOLD_MS = 2200;

interface CuratorScreenProps {
  submissions: RoundSubmission[];
  onComplete: (appraisal: AppraisalResponse) => void;
}

/**
 * Crisp 16-bit pixel-art Curator wearing a monocle and holding a magnifying glass.
 */
function PixelCuratorSprite() {
  return (
    <svg
      width="84"
      height="84"
      viewBox="0 0 28 28"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="pixelated drop-shadow-[0_4px_0_rgba(0,0,0,0.65)]"
    >
      {/* Silver Curator Hair / Beret */}
      <rect x="8" y="2" width="12" height="3" fill="#cfc7b8" />
      <rect x="6" y="4" width="16" height="3" fill="#b3aa9a" />
      {/* Head / Face */}
      <rect x="8" y="7" width="12" height="9" fill="#f0cfa8" />
      {/* Left Eye */}
      <rect x="10" y="10" width="2" height="2" fill="#1a1410" />
      {/* Right Eye + Antique Gold Monocle */}
      <rect x="15" y="9" width="4" height="4" fill="#d4af37" />
      <rect x="16" y="10" width="2" height="2" fill="#a8e0f0" />
      {/* Monocle Gold Chain */}
      <rect x="19" y="12" width="1" height="4" fill="#d4af37" />
      <rect x="18" y="16" width="1" height="2" fill="#d4af37" />
      {/* Distinguished Mustache */}
      <rect x="10" y="14" width="8" height="2" fill="#cfc7b8" />
      <rect x="9" y="15" width="2" height="1" fill="#b3aa9a" />
      <rect x="17" y="15" width="2" height="1" fill="#b3aa9a" />
      {/* Tweed Museum Jacket & Collar */}
      <rect x="6" y="17" width="16" height="9" fill="#4f3d2e" />
      <rect x="11" y="17" width="6" height="4" fill="#f4ebd9" />
      {/* Crimson Bow Tie */}
      <rect x="12" y="17" width="4" height="2" fill="#c93b3b" />
      <rect x="13" y="18" width="2" height="1" fill="#f0cf65" />
      {/* Magnifying Glass Held Out (Right Hand) */}
      <rect x="20" y="18" width="3" height="2" fill="#f0cfa8" />
      {/* Glass Handle */}
      <rect x="21" y="14" width="2" height="5" fill="#7a4c24" />
      {/* Magnifying Glass Rim & Lens */}
      <rect x="20" y="8" width="6" height="6" fill="#d4af37" />
      <rect x="21" y="9" width="4" height="4" fill="#9cd8eb" />
      <rect x="22" y="10" width="2" height="1" fill="#ffffff" />
    </svg>
  );
}

export function CuratorScreen({ submissions, onComplete }: CuratorScreenProps) {
  const [statusIndex, setStatusIndex] = useState(0);
  const calledRef = useRef(false);

  // Cycle witty retro inspection lines + playful detective suspense motif
  useEffect(() => {
    soundEngine.startCuratorMotif();
    const timer = window.setInterval(() => {
      setStatusIndex((prev) => (prev + 1) % STATUS_LINES.length);
    }, 850);
    return () => {
      window.clearInterval(timer);
      soundEngine.stopCuratorMotif();
    };
  }, []);

  // Call /api/appraise + enforce minimum 2.2s theatrical hold
  useEffect(() => {
    if (calledRef.current) return;
    calledRef.current = true;

    let cancelled = false;

    const runInspection = async () => {
      const holdPromise = new Promise<void>((resolve) =>
        window.setTimeout(resolve, MIN_THEATRICAL_HOLD_MS)
      );

      const appraisePromise = fetch("/api/appraise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          localSessionScores: getLocalSessionScores(),
          rounds: submissions.map((s) => ({
            artworkId: s.artwork.id,
            title: s.artwork.title,
            difficulty: s.artwork.difficulty,
            strokeCount: s.strokeCount,
            colorCount: s.colorCount,
            paintedBlocks: s.paintedBlocks,
            isBlank: s.isBlank,
            compositeBase64: s.compositeDataUrl,
          })),
        }),
      })
        .then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return (await res.json()) as AppraisalResponse;
        })
        .catch(
          (): AppraisalResponse => ({
            totalValuationUsd: 0,
            curatorHeadline: "CURATOR INSPECTION COMPLETE",
            globalPercentile: 50,
            topPercent: 50,
            percentileLabel: "Top 50% of today's forgers",
            source: "fallback",
            latencyMs: 0,
            estimatedCostUsd: Number((submissions.length * 0.002).toFixed(4)),
            rounds: submissions.map((s) => ({
              artworkId: s.artwork.id,
              title: s.artwork.title,
              valuationUsd: s.isBlank ? 0 : 185,
              criticRoast: s.isBlank
                ? "Invisible ink? Bold fraud. Zero dollars."
                : "Intriguing forgery—pending senior critic review.",
              personaName: "Chief Curator",
              personaStamp: s.isBlank ? "PHANTOM BRUSH" : "BOLD FORGER",
              proportionScore: s.isBlank ? 0 : 42,
              colorMatchScore: s.isBlank ? 0 : 48,
              chaosScore: s.isBlank ? 100 : 74,
              isGraffiti: false,
              isNsfw: false,
              confiscated: false,
              isBlank: s.isBlank,
              usedVisionAi: false,
            })),
          })
        );

      const [appraisal] = await Promise.all([appraisePromise, holdPromise]);
      if (!cancelled) {
        onComplete(appraisal);
      }
    };

    void runInspection();

    return () => {
      cancelled = true;
    };
  }, [submissions, onComplete]);

  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 px-4 py-6 overflow-hidden">
      {/* Header Banner */}
      <div className="text-center">
        <span className="inline-block bg-gold px-2.5 py-1 font-pixel text-[9px] text-ink uppercase tracking-widest shadow-[2px_2px_0_0_#000]">
          APPRAISAL IN PROGRESS
        </span>
      </div>

      {/* Animated 8-Bit Curator Sweeping Across Miniature Gold Frames */}
      <div className="w-full max-w-[360px] flex flex-col items-center">
        {/* Curator Track */}
        <div className="relative flex w-full justify-center overflow-hidden pb-1">
          <div className="curator-sweep">
            <div className="curator-bob">
              <PixelCuratorSprite />
            </div>
          </div>
        </div>

        {/* Miniature Gold Frames Row */}
        <div className="mt-1 flex w-full items-center justify-center gap-3">
          {submissions.map((sub, idx) => (
            <div
              key={`${sub.artwork.id}-${idx}`}
              className="flex flex-col items-center gap-1.5"
            >
              <PixelFrame
                variant="velvet"
                compact
                className="p-1 bg-velvet-deep w-[92px] h-[108px] flex items-center justify-center overflow-hidden"
              >
                {sub.compositeDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={sub.compositeDataUrl}
                    alt={`Submitted forgery ${idx + 1}: ${sub.artwork.title}`}
                    className="pixelated h-full w-full object-cover border border-gold-dim"
                  />
                ) : (
                  <div className="cutout-checkerboard h-full w-full border border-gold-dim" />
                )}
              </PixelFrame>
              <span className="font-pixel text-[7px] text-gold/80 uppercase">
                #{idx + 1} {sub.artwork.difficulty}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Cycling Retro Status Plaque */}
      <div className="w-full max-w-[340px]">
        <PixelFrame variant="cream" corners className="px-4 py-3 text-center">
          <p className="font-pixel text-[10px] sm:text-[11px] leading-relaxed text-ink">
            {STATUS_LINES[statusIndex]}
          </p>
          <p className="mt-1.5 font-mono text-[11px] font-bold text-ink/70">
            The Chief Curator is examining your brushwork...
          </p>
        </PixelFrame>
      </div>
    </div>
  );
}
