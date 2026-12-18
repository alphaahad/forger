import Link from "next/link";
import { ARTWORKS } from "@/data/artworks";
import { PixelFrame } from "@/components/ui/PixelFrame";

export default function DebugArtPage() {
  return (
    <div className="h-[100dvh] w-full overflow-y-auto gallery-backdrop px-4 py-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b-2 border-gold pb-4">
          <div>
            <h1 className="font-pixel text-base sm:text-lg text-gold">
              FORGER // DEBUG ARTWORK &amp; MASK PREVIEW
            </h1>
            <p className="mt-1 font-mono text-xs text-cream/80">
              Verifying all 9 crisp 16-bit local PNGs, cutout mask alignment, and
              4-color palettes.
            </p>
          </div>
          <Link
            href="/"
            className="pixel-box-sm bg-velvet px-3 py-2 font-pixel text-[10px] text-gold hover:bg-gold hover:text-ink"
          >
            &larr; BACK TO SPLASH
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {ARTWORKS.map((art) => (
            <PixelFrame
              key={art.id}
              variant="velvet"
              corners
              className="flex flex-col p-3.5"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span
                  className={`px-2 py-0.5 font-pixel text-[8px] uppercase ${
                    art.tier === "daily"
                      ? "bg-gold text-ink"
                      : "bg-velvet-deep text-gold border border-gold-dim"
                  }`}
                >
                  {art.tier}
                </span>
                <span
                  className={`px-2 py-0.5 font-pixel text-[8px] uppercase ${
                    art.difficulty === "Boss"
                      ? "bg-crimson text-cream"
                      : "bg-cream text-ink"
                  }`}
                >
                  {art.difficulty}
                </span>
              </div>

              {/* Artwork + Cutout Mask Overlay */}
              <div className="relative mx-auto w-full max-w-[280px] border-2 border-gold-dim bg-gallery">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={art.imagePath}
                  alt={art.title}
                  className="pixelated block w-full h-auto"
                />
                <div
                  style={{
                    left: `${art.mask.x}%`,
                    top: `${art.mask.y}%`,
                    width: `${art.mask.width}%`,
                    height: `${art.mask.height}%`,
                  }}
                  className="absolute border-2 border-crimson bg-crimson/20 shadow-[inset_0_0_0_1px_#f4ebd9]"
                >
                  <span className="absolute -top-4 left-0 bg-crimson px-1 font-mono text-[9px] font-bold text-cream whitespace-nowrap">
                    MASK {art.mask.x},{art.mask.y} ({art.mask.width}×
                    {art.mask.height}%)
                  </span>
                </div>
              </div>

              {/* Metadata Plaque */}
              <div className="mt-3 border-t border-gold-dim/50 pt-2.5">
                <h2 className="font-pixel text-[10px] leading-snug text-cream">
                  {art.title}
                </h2>
                <p className="mt-1 font-mono text-xs text-cream/75">
                  {art.artist} ({art.year})
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-gold/80">
                  {art.imagePath}
                </p>

                {/* 4-Color Palette Swatches */}
                <div className="mt-2.5 flex items-center gap-2">
                  {art.palette.map((hex) => (
                    <div
                      key={hex}
                      title={hex}
                      className="flex items-center gap-1 bg-velvet-deep px-1.5 py-1 border border-gold-dim/60"
                    >
                      <span
                        className="inline-block h-3 w-3 border border-cream/40"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="font-mono text-[9px] text-cream/80">
                        {hex}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </PixelFrame>
          ))}
        </div>
      </div>
    </div>
  );
}
