"use client";

import { formatUsd, type MuseumWallEntry } from "@/types/game";
import { PixelFrame } from "@/components/ui/PixelFrame";

interface MuseumWallModalProps {
  entries: MuseumWallEntry[];
  onClose: () => void;
}

export function MuseumWallModal({ entries, onClose }: MuseumWallModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="My Personal Museum Wall"
      className="absolute inset-0 z-40 flex items-center justify-center bg-gallery/90 p-3 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-[404px] max-h-full overflow-y-auto">
        <PixelFrame variant="velvet" corners className="p-3.5 bg-velvet">
          <div className="flex items-start justify-between gap-2 border-b-2 border-gold-dim pb-2">
            <div>
              <span className="inline-block bg-gold px-1.5 py-0.5 font-pixel text-[7px] text-ink uppercase">
                PRIVATE COLLECTION
              </span>
              <h2 className="mt-1 font-pixel text-[11px] text-gold-bright">
                MY MUSEUM WALL ({entries.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close museum wall"
              className="font-pixel text-[10px] text-cream/70 hover:text-crimson cursor-pointer"
            >
              [X]
            </button>
          </div>

          {entries.length === 0 ? (
            <p className="py-8 text-center font-mono text-xs text-cream/65">
              Complete a heist to hang your first forgery on the wall.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col border-2 border-gold-dim bg-velvet-deep p-2"
                >
                  <div className="relative h-[104px] w-full overflow-hidden border border-gold bg-gallery flex items-center justify-center">
                    {entry.confiscated ? (
                      <div className="flex h-full w-full items-center justify-center bg-crimson/90 p-1 text-center">
                        <span className="font-pixel text-[7px] text-cream">
                          CONFISCATED
                        </span>
                      </div>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={entry.compositeDataUrl}
                        alt={entry.title}
                        className="pixelated h-full w-full object-cover"
                      />
                    )}
                    <span className="absolute bottom-1 right-1 bg-gallery/90 border border-gold px-1 py-0.5 font-pixel text-[7px] text-gold-bright">
                      {formatUsd(entry.valuationUsd)}
                    </span>
                  </div>
                  <p className="mt-1.5 font-pixel text-[7px] text-cream truncate">
                    {entry.title}
                  </p>
                  <p className="mt-0.5 font-mono text-[9px] text-gold/85 truncate">
                    {entry.personaStamp}
                  </p>
                </div>
              ))}
            </div>
          )}
        </PixelFrame>
      </div>
    </div>
  );
}
