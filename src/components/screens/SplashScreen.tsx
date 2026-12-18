"use client";

import { PixelFrame } from "@/components/ui/PixelFrame";
import { PixelButton } from "@/components/ui/PixelButton";
import { DAILY_ARTWORKS, getArtworkById, type Artwork } from "@/data/artworks";

export interface ChallengeParams {
  name?: string;
  score?: string;
  artId?: string;
}

interface SplashScreenProps {
  challenge?: ChallengeParams;
  passUnlocked: boolean;
  activeVaultKey: string | null;
  onStartDaily: () => void;
  onStartArchive?: (artwork: Artwork) => void;
  onOpenArchive: () => void;
  onRestorePass: () => void;
  onResetDemo: () => void;
}

function formatScore(raw?: string): string {
  if (!raw) return "0";
  const cleaned = raw.replace(/[^0-9.,]/g, "");
  const num = Number(cleaned.replace(/,/g, ""));
  if (!Number.isNaN(num) && num > 0) {
    return num.toLocaleString("en-US");
  }
  return cleaned || raw;
}

export function SplashScreen({
  challenge,
  passUnlocked,
  activeVaultKey,
  onStartDaily,
  onStartArchive,
  onOpenArchive,
  onRestorePass,
  onResetDemo,
}: SplashScreenProps) {
  const hasChallenge = Boolean(challenge?.name && challenge?.score);
  const challengedArt = getArtworkById(challenge?.artId);
  const featuredArt = challengedArt ?? DAILY_ARTWORKS[0];
  const isArchiveChallenge = Boolean(
    challengedArt && challengedArt.tier === "archive" && onStartArchive
  );

  return (
    <div className="flex h-full flex-col justify-between gap-2.5 px-4 py-3.5 overflow-y-auto">
      {/* Optional Gold Challenge Banner (?challenge=name&score=amount&art=id) */}
      {hasChallenge && (
        <div className="px-0.5 pt-0.5">
          <PixelFrame variant="gold" compact className="px-3 py-2 text-center">
            <p className="font-pixel text-[9px] sm:text-[10px] leading-relaxed tracking-wide text-ink uppercase">
              BEAT {challenge!.name!.toUpperCase()}&apos;S $
              {formatScore(challenge!.score)} HEIST
            </p>
            {challengedArt && (
              <p className="mt-1 font-mono text-[11px] font-bold text-ink/80">
                Target: {challengedArt.title} ({challengedArt.year})
              </p>
            )}
          </PixelFrame>
        </div>
      )}

      {/* Center Hero: Framed Masterpiece Preview + Museum Plaque */}
      <div className="flex flex-1 flex-col items-center justify-center gap-3.5 my-auto py-1">
        {/* Framed 16-Bit Masterpiece Teaser */}
        <div className="relative w-[172px] sm:w-[196px]">
          <PixelFrame variant="velvet" corners className="p-2 bg-velvet-deep">
            <div className="relative overflow-hidden bg-gallery border-2 border-gold-dim">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featuredArt.imagePath}
                alt={featuredArt.title}
                className="pixel-art-pop block w-full h-auto max-h-[200px] object-cover"
              />
              {/* Cutout target reticle preview */}
              <div
                aria-hidden="true"
                style={{
                  left: `${featuredArt.mask.x}%`,
                  top: `${featuredArt.mask.y}%`,
                  width: `${featuredArt.mask.width}%`,
                  height: `${featuredArt.mask.height}%`,
                }}
                className="absolute border-2 border-dashed border-gold-bright bg-gallery/35 shadow-[inset_0_0_0_1px_rgba(20,17,15,0.85)]"
              />
            </div>
          </PixelFrame>

          {/* Daily Edition Badge */}
          <div className="mt-2 flex justify-center">
            <span className="inline-block whitespace-nowrap bg-velvet-crimson border border-gold px-2.5 py-0.5 font-pixel text-[8px] tracking-widest text-cream uppercase shadow-[2px_2px_0_0_#000]">
              GALLERY WING • 3 ROUNDS
            </span>
          </div>
        </div>

        {/* Museum Cream Plaque with Title & 1-Sentence Goal */}
        <div className="w-full px-0.5">
          <PixelFrame variant="cream" corners className="px-4 py-3 text-center">
            <h1 className="font-pixel text-base sm:text-lg tracking-[0.14em] text-ink">
              FORGER
            </h1>
            <div
              aria-hidden="true"
              className="mx-auto my-2 h-[2px] w-16 bg-gold-dim"
            />
            <p className="font-mono text-xs sm:text-[13px] font-bold leading-relaxed text-ink">
              Memorize the masterpiece. Forge the missing piece in 30s. Fool
              the AI critic.
            </p>
          </PixelFrame>
        </div>
      </div>

      {/* Bottom Action Stack */}
      <div className="shrink-0 flex flex-col gap-2.5 px-0.5 pb-1">
        <PixelButton
          variant="gold"
          size="lg"
          fullWidth
          onClick={onStartDaily}
        >
          [ START TODAY&apos;S HEIST (3 ROUNDS) ]
        </PixelButton>

        {isArchiveChallenge && challengedArt && onStartArchive && (
          <PixelButton
            variant="cream"
            size="sm"
            fullWidth
            onClick={() => onStartArchive(challengedArt)}
          >
            [ FORGE {challengedArt.shortTitle.toUpperCase()} (1 ROUND) ]
          </PixelButton>
        )}

        {passUnlocked ? (
          <PixelButton
            variant="velvet"
            size="sm"
            fullWidth
            onClick={onOpenArchive}
          >
            [ ARCHIVE GALLERY ★ {activeVaultKey ?? "UNLOCKED"} ]
          </PixelButton>
        ) : (
          <PixelButton
            variant="velvet"
            size="sm"
            fullWidth
            onClick={onRestorePass}
          >
            [ Restore Pass ]
          </PixelButton>
        )}

        <div className="flex items-center justify-between px-1 font-mono text-[10px] text-cream/55">
          <span>NO LOGIN REQUIRED • CC0</span>
          <button
            type="button"
            onClick={onResetDemo}
            className="text-cream/45 hover:text-crimson cursor-pointer"
          >
            [Reset Demo]
          </button>
        </div>
      </div>
    </div>
  );
}
