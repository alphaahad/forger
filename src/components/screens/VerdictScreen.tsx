"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  formatUsd,
  type AppraisalResponse,
  type RoundAppraisal,
  type RoundSubmission,
} from "@/types/game";
import { exportSharePlaque } from "@/lib/sharePlaque";
import { PixelFrame } from "@/components/ui/PixelFrame";
import { PixelButton } from "@/components/ui/PixelButton";

interface VerdictScreenProps {
  submissions: RoundSubmission[];
  appraisal: AppraisalResponse;
  streak: number;
  passUnlocked: boolean;
  onNotify: (message: string) => void;
  onSharePlaqueExported: (artworkId: string, method: "shared" | "downloaded") => void;
  onChallengeLinkCopied: (artworkId: string, score: number) => void;
  onOpenArchiveOrPaywall: () => void;
  onOpenCustomChallengeOrPaywall: () => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
}

interface GalleryItem {
  originalIndex: number;
  submission: RoundSubmission;
  appraisal: RoundAppraisal;
}

function getCountdownToMidnight(): string {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

export function VerdictScreen({
  submissions,
  appraisal,
  streak,
  passUnlocked,
  onNotify,
  onSharePlaqueExported,
  onChallengeLinkCopied,
  onOpenArchiveOrPaywall,
  onOpenCustomChallengeOrPaywall,
  onPlayAgain,
  onBackToLobby,
}: VerdictScreenProps) {
  // Pin the funniest / most extreme piece first (guardrail hit or highest valuation)
  const orderedGallery = useMemo<GalleryItem[]>(() => {
    const items: GalleryItem[] = submissions.map((submission, idx) => ({
      originalIndex: idx,
      submission,
      appraisal: appraisal.rounds[idx] ?? {
        artworkId: submission.artwork.id,
        title: submission.artwork.title,
        valuationUsd: 0,
        criticRoast: "Appraisal sealed.",
        personaName: "Chief Curator",
        personaStamp: "MYSTERY PIECE",
        isGraffiti: false,
        isNsfw: false,
        confiscated: false,
        isBlank: submission.isBlank,
        usedVisionAi: false,
      },
    }));

    if (items.length <= 1) return items;

    const scoreExtreme = (item: GalleryItem) => {
      if (item.appraisal.confiscated) return 1_000_000_000;
      if (item.appraisal.isGraffiti) return 900_000_000;
      if (item.appraisal.isBlank) return 800_000_000;
      return item.appraisal.valuationUsd;
    };

    const sorted = [...items].sort((a, b) => scoreExtreme(b) - scoreExtreme(a));
    return sorted;
  }, [submissions, appraisal.rounds]);

  const [activeTab, setActiveTab] = useState(0);
  const [displayedValuation, setDisplayedValuation] = useState(0);
  const [midnightClock, setMidnightClock] = useState<string>(() =>
    getCountdownToMidnight()
  );
  const [isExporting, setIsExporting] = useState(false);

  const touchStartXRef = useRef<number | null>(null);

  // Animated rolling dollar counter
  useEffect(() => {
    const target = appraisal.totalValuationUsd;
    if (target <= 0) {
      setDisplayedValuation(0);
      return;
    }

    const duration = 900;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayedValuation(target * eased);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplayedValuation(target);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [appraisal.totalValuationUsd]);

  // Live countdown timer to tomorrow's Daily Heist (next midnight)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setMidnightClock(getCountdownToMidnight());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const currentItem = orderedGallery[activeTab] ?? orderedGallery[0];

  const handlePrev = () => {
    setActiveTab((prev) => (prev - 1 + orderedGallery.length) % orderedGallery.length);
  };

  const handleNext = () => {
    setActiveTab((prev) => (prev + 1) % orderedGallery.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || orderedGallery.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const dx = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 40) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
  };

  const handleDownloadPlaque = async () => {
    if (!currentItem || isExporting) return;
    setIsExporting(true);
    try {
      const method = await exportSharePlaque({
        submission: currentItem.submission,
        appraisal: currentItem.appraisal,
        percentileLabel: appraisal.percentileLabel,
        streak,
      });
      onSharePlaqueExported(currentItem.submission.artwork.id, method);
      onNotify(
        method === "shared"
          ? "9:16 Share Plaque shared!"
          : "9:16 Share Plaque downloaded (1080×1920 PNG)!"
      );
    } catch {
      onNotify("Could not generate Share Plaque. Try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleChallengeFriend = async () => {
    if (!currentItem) return;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://forger.app";
    const scoreParam = Math.round(appraisal.totalValuationUsd);
    const url = `${origin}/?challenge=Forger&score=${scoreParam}&art=${encodeURIComponent(
      currentItem.submission.artwork.id
    )}`;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
    } catch {
      // Fallback still notifies cleanly
    }

    onChallengeLinkCopied(currentItem.submission.artwork.id, scoreParam);
    onNotify("Challenge link copied!");
  };

  const displayStreak = Math.max(1, streak);

  return (
    <div className="flex h-full flex-col gap-3 px-3.5 py-3 overflow-y-auto">
      {/* Top: Combined Heist Valuation + Global Percentile + Streak */}
      <PixelFrame variant="gold" compact className="px-3 py-2.5 text-center shrink-0">
        <p className="font-pixel text-[8px] sm:text-[9px] text-ink/80 uppercase tracking-wider">
          {appraisal.curatorHeadline}
        </p>
        <p className="mt-1 font-pixel text-lg sm:text-xl text-ink tabular-nums">
          {formatUsd(displayedValuation)}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 font-mono text-[11px] font-bold text-ink">
          <span>{appraisal.percentileLabel}</span>
          <span aria-hidden="true">•</span>
          <span>🔥 {displayStreak}-Day Heist Streak</span>
        </div>
      </PixelFrame>

      {/* Swipeable / Tabbed 3-Piece Gold-Framed Gallery */}
      {currentItem && (
        <div
          className="shrink-0"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Gallery Tabs */}
          {orderedGallery.length > 1 && (
            <div className="mb-2 flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous forgery"
                className="pixel-box-sm bg-velvet-deep px-2 py-1 font-pixel text-[9px] text-gold hover:bg-gold hover:text-ink cursor-pointer"
              >
                ◀
              </button>

              <div className="flex flex-1 items-center justify-center gap-1.5">
                {orderedGallery.map((item, idx) => {
                  const isActive = idx === activeTab;
                  return (
                    <button
                      key={`${item.submission.artwork.id}-${item.originalIndex}`}
                      type="button"
                      onClick={() => setActiveTab(idx)}
                      className={`px-2 py-1 font-pixel text-[8px] uppercase cursor-pointer border-2 ${
                        isActive
                          ? "border-gold bg-gold text-ink"
                          : "border-gold-dim bg-velvet-deep text-cream/80 hover:border-gold"
                      }`}
                    >
                      {idx === 0 ? "★ TOP" : `#${idx + 1}`}{" "}
                      {formatUsd(item.appraisal.valuationUsd)}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next forgery"
                className="pixel-box-sm bg-velvet-deep px-2 py-1 font-pixel text-[9px] text-gold hover:bg-gold hover:text-ink cursor-pointer"
              >
                ▶
              </button>
            </div>
          )}

          {/* Active Forged Masterpiece Card */}
          <PixelFrame variant="velvet" corners className="p-3 bg-velvet-deep">
            <div className="flex gap-3 items-start">
              {/* Gold-Framed Forgery Image (or CONFISCATED stamp) */}
              <div className="relative shrink-0 w-[108px] sm:w-[120px] border-2 border-gold bg-gallery overflow-hidden">
                {currentItem.appraisal.confiscated ? (
                  <div className="flex h-[132px] w-full flex-col items-center justify-center bg-crimson/90 p-2 text-center border-2 border-cream">
                    <span className="font-pixel text-[8px] leading-relaxed text-cream">
                      CONFISCATED
                    </span>
                    <span className="mt-1 font-pixel text-[7px] text-cream/90">
                      BY INTERPOL
                    </span>
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={currentItem.submission.compositeDataUrl}
                    alt={currentItem.submission.artwork.title}
                    className="pixelated block w-full h-auto max-h-[148px] object-cover"
                  />
                )}
              </div>

              {/* Appraisal Details */}
              <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span
                    className={`inline-block px-1.5 py-0.5 font-pixel text-[7px] uppercase ${
                      currentItem.appraisal.confiscated ||
                      currentItem.appraisal.isGraffiti ||
                      currentItem.appraisal.isBlank
                        ? "bg-crimson text-cream"
                        : "bg-gold text-ink"
                    }`}
                  >
                    {currentItem.appraisal.personaStamp}
                  </span>
                  <span className="font-pixel text-[10px] text-gold">
                    {formatUsd(currentItem.appraisal.valuationUsd)}
                  </span>
                </div>

                <h2 className="font-pixel text-[9px] text-cream leading-snug">
                  {currentItem.submission.artwork.title}
                </h2>

                {/* Critic Roast Plaque */}
                <div className="bg-cream text-ink p-2 border-2 border-gold-dim">
                  <p className="font-mono text-[11px] font-bold leading-snug">
                    &ldquo;{currentItem.appraisal.criticRoast}&rdquo;
                  </p>
                  <p className="mt-1 font-mono text-[9px] text-ink/70">
                    — {currentItem.appraisal.personaName}
                  </p>
                </div>
              </div>
            </div>
          </PixelFrame>
        </div>
      )}

      {/* Viral Share Actions */}
      <div className="shrink-0 flex flex-col gap-2.5">
        <PixelButton
          variant="gold"
          size="md"
          fullWidth
          disabled={isExporting}
          onClick={() => void handleDownloadPlaque()}
        >
          {isExporting
            ? "RENDERING 1080×1920 PNG..."
            : "[ DOWNLOAD 9:16 SHARE PLAQUE ]"}
        </PixelButton>

        <PixelButton
          variant="cream"
          size="sm"
          fullWidth
          onClick={() => void handleChallengeFriend()}
        >
          [ CHALLENGE A FRIEND ]
        </PixelButton>
      </div>

      {/* Post-Game Stack Directly Below */}
      <div className="shrink-0 border-t-2 border-gold-dim/50 pt-3 flex flex-col gap-2.5 pb-2">
        {/* 1. Live Countdown Timer to Tomorrow's Daily Heist */}
        <div className="flex items-center justify-between bg-velvet-deep border-2 border-gold-dim/70 px-3 py-2">
          <span className="font-pixel text-[8px] text-cream/80 uppercase">
            NEXT DAILY HEIST
          </span>
          <span className="font-pixel text-[10px] text-gold tabular-nums">
            {midnightClock}
          </span>
        </div>

        {/* 2. Unlimited & Archive CTA */}
        <PixelButton
          variant="velvet"
          size="sm"
          fullWidth
          onClick={onOpenArchiveOrPaywall}
        >
          {passUnlocked
            ? "[ PLAY ARCHIVE (6 MASTERPIECES) ★ ]"
            : "[ PLAY UNLIMITED & ARCHIVE (6+ MASTERPIECES) ]"}
        </PixelButton>

        {/* 3. Custom Friend Challenge CTA */}
        <PixelButton
          variant="velvet"
          size="sm"
          fullWidth
          onClick={onOpenCustomChallengeOrPaywall}
        >
          [ CREATE CUSTOM FRIEND CHALLENGE ]
        </PixelButton>

        {/* Replay / Lobby Footer */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onPlayAgain}
            className="font-mono text-[11px] font-bold text-gold hover:underline cursor-pointer"
          >
            ↻ Replay Heist
          </button>
          <button
            type="button"
            onClick={onBackToLobby}
            className="font-mono text-[11px] text-cream/70 hover:text-cream cursor-pointer"
          >
            Gallery Lobby →
          </button>
        </div>
      </div>
    </div>
  );
}
