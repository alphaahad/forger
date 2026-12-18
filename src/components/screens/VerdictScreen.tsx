"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ARCHIVE_ARTWORKS, type Artwork } from "@/data/artworks";
import {
  formatUsd,
  type AppraisalResponse,
  type PaywallTrigger,
  type PlaqueFrameStyle,
  type RoundAppraisal,
  type RoundSubmission,
} from "@/types/game";
import { exportSharePlaque } from "@/lib/sharePlaque";
import { soundEngine } from "@/lib/sound";
import { PixelFrame } from "@/components/ui/PixelFrame";
import { PixelButton } from "@/components/ui/PixelButton";

interface VerdictScreenProps {
  submissions: RoundSubmission[];
  appraisal: AppraisalResponse;
  streak: number;
  passUnlocked: boolean;
  museumWallCount: number;
  onNotify: (message: string) => void;
  onSharePlaqueExported: (
    artworkId: string,
    method: "shared" | "downloaded",
    frameStyle: PlaqueFrameStyle
  ) => void;
  onChallengeLinkCopied: (artworkId: string, score: number) => void;
  onOpenPaywall: (trigger: PaywallTrigger, headline?: string) => void;
  onRedeemPiece: (artwork: Artwork) => void;
  onStartArchiveArtwork: (artwork: Artwork) => void;
  onOpenMuseumWall: () => void;
  onOpenCustomChallenge: () => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onResetDemo: () => void;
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
  const diffSec = Math.max(
    0,
    Math.floor((midnight.getTime() - now.getTime()) / 1000)
  );
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

const FRAME_OPTIONS: Array<{
  id: PlaqueFrameStyle;
  label: string;
  proOnly: boolean;
}> = [
  { id: "bronze", label: "Classic Bronze", proOnly: false },
  { id: "gold", label: "Gilded Gold", proOnly: true },
  { id: "interpol", label: "Interpol", proOnly: true },
];

export function VerdictScreen({
  submissions,
  appraisal,
  streak,
  passUnlocked,
  museumWallCount,
  onNotify,
  onSharePlaqueExported,
  onChallengeLinkCopied,
  onOpenPaywall,
  onRedeemPiece,
  onStartArchiveArtwork,
  onOpenMuseumWall,
  onOpenCustomChallenge,
  onPlayAgain,
  onBackToLobby,
  onResetDemo,
}: VerdictScreenProps) {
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
        proportionScore: 40,
        colorMatchScore: 45,
        chaosScore: 70,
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

    return [...items].sort((a, b) => scoreExtreme(b) - scoreExtreme(a));
  }, [submissions, appraisal.rounds]);

  const [activeTab, setActiveTab] = useState(0);
  const [displayedValuation, setDisplayedValuation] = useState(0);
  const [midnightClock, setMidnightClock] = useState<string>(() =>
    getCountdownToMidnight()
  );
  const [frameStyle, setFrameStyle] = useState<PlaqueFrameStyle>("bronze");
  const [compareSplit, setCompareSplit] = useState(50);
  const [isExporting, setIsExporting] = useState(false);
  const [shaking, setShaking] = useState(true);

  const touchStartXRef = useRef<number | null>(null);
  const fanfarePlayedRef = useRef(false);

  // Trigger verdict fanfare / sad trombone + 150ms screen shake on mount
  useEffect(() => {
    if (!fanfarePlayedRef.current) {
      fanfarePlayedRef.current = true;
      soundEngine.playVerdictFanfare(appraisal.totalValuationUsd);
    }
    const t = window.setTimeout(() => setShaking(false), 180);
    return () => window.clearTimeout(t);
  }, [appraisal.totalValuationUsd]);

  // Animated rolling dollar counter
  useEffect(() => {
    const target = appraisal.totalValuationUsd;
    if (target <= 0) {
      setDisplayedValuation(0);
      return;
    }

    const duration = 850;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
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
  const isHighValuation = appraisal.totalValuationUsd >= 10_000;

  const handlePrev = () => {
    setActiveTab(
      (prev) => (prev - 1 + orderedGallery.length) % orderedGallery.length
    );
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

  const handleSelectFrame = (style: PlaqueFrameStyle, proOnly: boolean) => {
    if (proOnly && !passUnlocked) {
      onOpenPaywall(
        "frame",
        "UNLOCK GILDED GOLD & INTERPOL CLASSIFIED PLAQUES"
      );
      return;
    }
    setFrameStyle(style);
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
        frameStyle,
      });
      onSharePlaqueExported(
        currentItem.submission.artwork.id,
        method,
        frameStyle
      );
      onNotify(
        method === "shared"
          ? "9:16 Share Plaque shared!"
          : `9:16 ${frameStyle.toUpperCase()} Plaque downloaded (1080×1920 PNG)!`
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
      // ignore clipboard error
    }

    onChallengeLinkCopied(currentItem.submission.artwork.id, scoreParam);
    onNotify("Challenge link copied!");
  };

  const handleRedeemClick = () => {
    if (!currentItem) return;
    if (passUnlocked) {
      onRedeemPiece(currentItem.submission.artwork);
    } else {
      onOpenPaywall(
        "rematch",
        `DON'T LET ${formatUsd(
          currentItem.appraisal.valuationUsd
        )} BE YOUR LEGACY — UNLOCK INSTANT REMATCHES`
      );
    }
  };

  const displayStreak = Math.max(1, streak);

  return (
    <div
      className={`flex h-full flex-col gap-3 px-3.5 py-3 overflow-y-auto ${
        shaking ? "screen-shake" : ""
      }`}
    >
      {/* Top: Combined Heist Valuation + Stamp-Slam + Gold Sparkles ($10K+) */}
      <div className="relative shrink-0">
        {isHighValuation && (
          <>
            <span
              aria-hidden="true"
              className="gold-sparkle pointer-events-none absolute -top-1 left-4 z-10 text-sm text-gold-bright"
            >
              ✦
            </span>
            <span
              aria-hidden="true"
              style={{ animationDelay: "0.35s" }}
              className="gold-sparkle pointer-events-none absolute top-2 right-5 z-10 text-xs text-cream"
            >
              ✦
            </span>
            <span
              aria-hidden="true"
              style={{ animationDelay: "0.7s" }}
              className="gold-sparkle pointer-events-none absolute bottom-1 right-12 z-10 text-sm text-gold-bright"
            >
              ✦
            </span>
          </>
        )}

        <PixelFrame variant="gold" compact className="px-3 py-2.5 text-center">
          <p className="font-pixel text-[8px] sm:text-[9px] text-ink/80 uppercase tracking-wider">
            {appraisal.curatorHeadline}
          </p>
          <p className="stamp-slam mt-1 font-pixel text-lg sm:text-xl text-ink tabular-nums">
            {formatUsd(displayedValuation)}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 font-mono text-[11px] font-bold text-ink">
            <span>{appraisal.percentileLabel}</span>
            <span aria-hidden="true">•</span>
            <span>🔥 {displayStreak}-Day Heist Streak</span>
          </div>
        </PixelFrame>
      </div>

      {/* Swipeable / Tabbed 3-Piece Gold-Framed Gallery */}
      {currentItem && (
        <div
          className="shrink-0 flex flex-col gap-2"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {orderedGallery.length > 1 && (
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous forgery"
                className="pixel-box-sm bg-velvet-deep px-2 py-1 font-pixel text-[9px] text-gold-bright hover:bg-gold hover:text-ink cursor-pointer"
              >
                ◀
              </button>

              <div className="flex flex-1 items-center justify-center gap-1 overflow-x-auto">
                {orderedGallery.map((item, idx) => {
                  const isActive = idx === activeTab;
                  return (
                    <button
                      key={`${item.submission.artwork.id}-${item.originalIndex}`}
                      type="button"
                      onClick={() => setActiveTab(idx)}
                      className={`px-2 py-1 font-pixel text-[7px] sm:text-[8px] uppercase cursor-pointer border-2 whitespace-nowrap ${
                        isActive
                          ? "border-gold-bright bg-gold text-ink"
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
                className="pixel-box-sm bg-velvet-deep px-2 py-1 font-pixel text-[9px] text-gold-bright hover:bg-gold hover:text-ink cursor-pointer"
              >
                ▶
              </button>
            </div>
          )}

          {/* Active Forged Masterpiece Card */}
          <PixelFrame variant="velvet" corners className="p-3 bg-velvet-deep">
            <div className="flex gap-3 items-start">
              {/* Full Uncropped Gold-Framed Forgery Image */}
              <div className="relative shrink-0 w-[104px] sm:w-[116px] border-2 border-gold-bright bg-gallery overflow-hidden">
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
                    className="pixel-art-pop block w-full h-auto max-h-[146px] object-cover"
                  />
                )}
              </div>

              {/* Appraisal Details */}
              <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span
                    className={`stamp-slam inline-block px-1.5 py-0.5 font-pixel text-[7px] uppercase ${
                      currentItem.appraisal.confiscated ||
                      currentItem.appraisal.isGraffiti ||
                      currentItem.appraisal.isBlank ||
                      currentItem.appraisal.valuationUsd < 500
                        ? "bg-crimson text-cream"
                        : "bg-gold text-ink"
                    }`}
                  >
                    {currentItem.appraisal.personaStamp}
                  </span>
                  <span className="font-pixel text-[10px] text-gold-bright">
                    {formatUsd(currentItem.appraisal.valuationUsd)}
                  </span>
                </div>

                <h2 className="font-pixel text-[9px] text-cream leading-snug">
                  {currentItem.submission.artwork.shortTitle}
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

            {/* Hook A: Instant Rematch ("Redeem This Piece") */}
            <div className="mt-2.5">
              <PixelButton
                variant="crimson"
                size="sm"
                fullWidth
                onClick={handleRedeemClick}
              >
                [ 🔄 REDEEM THIS PIECE ]
              </PixelButton>
            </div>

            {/* Hook B: Curator's Forensics + Original vs. Forgery Drag Slider */}
            <div className="mt-2.5 border-t-2 border-gold-dim/40 pt-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-pixel text-[8px] text-gold-bright uppercase">
                  CURATOR&apos;S FORENSICS
                </span>
                <span className="font-mono text-[10px] font-bold text-crimson">
                  Chaos: {currentItem.appraisal.chaosScore}/100
                </span>
              </div>

              <div className="relative overflow-hidden border border-gold-dim/60 bg-gallery/80 p-2">
                <div className={passUnlocked ? "" : "blur-[4px] select-none pointer-events-none"}>
                  <div className="grid grid-cols-2 gap-2 text-[10px] font-mono mb-2">
                    <div className="bg-velvet px-2 py-1 border border-gold-dim/50 flex justify-between">
                      <span className="text-cream/70">Proportion</span>
                      <span className="font-bold text-gold-bright">
                        {currentItem.appraisal.proportionScore}%
                      </span>
                    </div>
                    <div className="bg-velvet px-2 py-1 border border-gold-dim/50 flex justify-between">
                      <span className="text-cream/70">Color Match</span>
                      <span className="font-bold text-gold-bright">
                        {currentItem.appraisal.colorMatchScore}%
                      </span>
                    </div>
                  </div>

                  {/* Interactive Original vs. Forgery Drag-Reveal Slider */}
                  {!currentItem.appraisal.confiscated && (
                    <div className="flex flex-col gap-1.5">
                      <div className="relative mx-auto h-[110px] w-[140px] overflow-hidden border border-gold-dim bg-velvet-deep">
                        {/* Base: Forgery */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={currentItem.submission.compositeDataUrl}
                          alt="Your forgery"
                          className="pixelated absolute inset-0 h-full w-full object-cover"
                        />
                        {/* Clipped Overlay: Original */}
                        <div
                          style={{ width: `${compareSplit}%` }}
                          className="absolute inset-y-0 left-0 overflow-hidden border-r-2 border-gold-bright"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={currentItem.submission.artwork.imagePath}
                            alt="Original masterpiece"
                            className="pixelated h-full w-[140px] max-w-none object-cover"
                          />
                        </div>
                        <span className="absolute top-1 left-1 bg-gallery/85 px-1 font-pixel text-[6px] text-gold-bright">
                          ORIG
                        </span>
                        <span className="absolute top-1 right-1 bg-gallery/85 px-1 font-pixel text-[6px] text-crimson">
                          FAKE
                        </span>
                      </div>

                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={compareSplit}
                        aria-label="Slide to compare Original vs Forgery"
                        onChange={(e) => setCompareSplit(Number(e.target.value))}
                        className="w-full accent-gold cursor-pointer"
                      />
                    </div>
                  )}
                </div>

                {!passUnlocked && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-gallery/55 p-2 text-center">
                    <PixelButton
                      variant="gold"
                      size="sm"
                      onClick={() =>
                        onOpenPaywall(
                          "forensics",
                          "UNLOCK CURATOR'S FORENSICS + ORIGINAL SLIDER"
                        )
                      }
                    >
                      [ 🔓 UNLOCK FORENSICS ]
                    </PixelButton>
                  </div>
                )}
              </div>
            </div>
          </PixelFrame>
        </div>
      )}

      {/* Hook D: 3 Collector's Plaque Frame Selector + Viral Share Actions */}
      <div className="shrink-0 flex flex-col gap-2">
        <div className="grid grid-cols-3 gap-1.5">
          {FRAME_OPTIONS.map((opt) => {
            const active = frameStyle === opt.id;
            const locked = opt.proOnly && !passUnlocked;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectFrame(opt.id, opt.proOnly)}
                className={`px-1.5 py-1.5 border-2 font-pixel text-[7px] uppercase cursor-pointer text-center ${
                  active
                    ? "border-gold-bright bg-gold text-ink"
                    : "border-gold-dim/70 bg-velvet-deep text-cream/85 hover:border-gold"
                }`}
              >
                {opt.label} {locked ? "🔒" : ""}
              </button>
            );
          })}
        </div>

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
          <span className="font-pixel text-[10px] text-gold-bright tabular-nums">
            {midnightClock}
          </span>
        </div>

        {/* Hook C: Visual "Locked Museum Wing" Horizontal Gallery */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-pixel text-[8px] text-gold-bright uppercase">
              {passUnlocked
                ? "★ ARCHIVE WING UNLOCKED"
                : "🔒 LOCKED MUSEUM WING (6 MASTERPIECES)"}
            </span>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-1.5">
            {ARCHIVE_ARTWORKS.map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => {
                  if (passUnlocked) {
                    onStartArchiveArtwork(art);
                  } else {
                    onOpenPaywall(
                      "archive",
                      `UNLOCK ${art.title.toUpperCase()} + FULL ARCHIVE`
                    );
                  }
                }}
                className="group shrink-0 w-[104px] border-2 border-gold-dim bg-velvet-deep p-1.5 text-left hover:border-gold-bright cursor-pointer transition-colors"
              >
                <div className="relative h-[78px] w-full overflow-hidden border border-gold-dim/60 bg-gallery">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={art.imagePath}
                    alt={art.title}
                    className={`pixel-art-pop h-full w-full object-cover ${
                      passUnlocked ? "" : "brightness-75"
                    }`}
                  />
                  <span
                    className={`absolute top-1 left-1 px-1 py-0.5 font-pixel text-[6px] uppercase ${
                      art.wingTag === "BOSS"
                        ? "bg-crimson text-cream"
                        : "bg-gold text-ink"
                    }`}
                  >
                    {art.wingTag ?? "EXPERT"}
                  </span>
                  {!passUnlocked && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center bg-gallery/30 text-lg drop-shadow-[0_2px_2px_#000]"
                    >
                      🔒
                    </span>
                  )}
                </div>
                <p className="mt-1 font-pixel text-[7px] text-cream truncate">
                  {art.shortTitle}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Hook D: Personal Museum Wall + Custom Friend Challenge */}
        <div className="grid grid-cols-2 gap-2">
          <PixelButton
            variant="velvet"
            size="sm"
            fullWidth
            onClick={() => {
              if (passUnlocked) {
                onOpenMuseumWall();
              } else {
                onOpenPaywall(
                  "archive",
                  "UNLOCK YOUR PERSONAL MUSEUM WALL + ARCHIVE"
                );
              }
            }}
          >
            {passUnlocked
              ? `WALL (${museumWallCount})`
              : "🔒 MUSEUM WALL"}
          </PixelButton>

          <PixelButton
            variant="velvet"
            size="sm"
            fullWidth
            onClick={onOpenCustomChallenge}
          >
            1v1 CHALLENGE
          </PixelButton>
        </div>

        {/* Replay / Lobby / Reset Demo Footer */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onPlayAgain}
            className="font-mono text-[11px] font-bold text-gold-bright hover:underline cursor-pointer"
          >
            ↻ Replay
          </button>
          <button
            type="button"
            onClick={onBackToLobby}
            className="font-mono text-[11px] text-cream/75 hover:text-cream cursor-pointer"
          >
            Lobby
          </button>
          <button
            type="button"
            onClick={onResetDemo}
            className="font-mono text-[10px] text-cream/45 hover:text-crimson cursor-pointer"
          >
            [Reset Demo]
          </button>
        </div>
      </div>
    </div>
  );
}
