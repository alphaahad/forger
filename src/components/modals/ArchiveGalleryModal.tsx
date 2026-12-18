"use client";

import { ARCHIVE_ARTWORKS, type Artwork } from "@/data/artworks";
import { PixelFrame } from "@/components/ui/PixelFrame";

interface ArchiveGalleryModalProps {
  onClose: () => void;
  onSelectArtwork: (artwork: Artwork) => void;
}

export function ArchiveGalleryModal({
  onClose,
  onSelectArtwork,
}: ArchiveGalleryModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Unlocked Archive Gallery"
      className="absolute inset-0 z-40 flex items-center justify-center bg-gallery/90 p-3 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-[400px] max-h-full overflow-y-auto">
        <PixelFrame variant="velvet" corners className="p-3.5 bg-velvet">
          <div className="flex items-start justify-between gap-2 border-b-2 border-gold-dim pb-2">
            <div>
              <span className="inline-block bg-gold px-1.5 py-0.5 font-pixel text-[7px] text-ink uppercase">
                COLLECTOR ARCHIVE UNLOCKED
              </span>
              <h2 className="mt-1 font-pixel text-[11px] text-gold">
                PICK A MASTERPIECE (5s PEEK)
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close archive gallery"
              className="font-pixel text-[10px] text-cream/70 hover:text-crimson cursor-pointer"
            >
              [X]
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {ARCHIVE_ARTWORKS.map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => onSelectArtwork(art)}
                className="group flex flex-col border-2 border-gold-dim bg-velvet-deep p-2 text-left hover:border-gold cursor-pointer transition-colors"
              >
                <div className="relative h-[96px] w-full overflow-hidden border border-gold-dim/60 bg-gallery flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={art.imagePath}
                    alt={art.title}
                    className="pixelated h-full w-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <span
                    className={`absolute top-1 right-1 px-1 py-0.5 font-pixel text-[6px] uppercase ${
                      art.difficulty === "Boss"
                        ? "bg-crimson text-cream"
                        : "bg-gold text-ink"
                    }`}
                  >
                    {art.difficulty}
                  </span>
                </div>
                <p className="mt-1.5 font-pixel text-[8px] leading-snug text-cream line-clamp-2">
                  {art.title}
                </p>
                <p className="mt-0.5 font-mono text-[9px] text-cream/60 truncate">
                  {art.artist}
                </p>
              </button>
            ))}
          </div>
        </PixelFrame>
      </div>
    </div>
  );
}
