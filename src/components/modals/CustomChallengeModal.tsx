"use client";

import { useState, type FormEvent } from "react";
import { ARCHIVE_ARTWORKS, type Artwork } from "@/data/artworks";
import { PixelFrame } from "@/components/ui/PixelFrame";
import { PixelButton } from "@/components/ui/PixelButton";

interface CustomChallengeModalProps {
  defaultScore: number;
  onClose: () => void;
  onGenerated: (payload: { name: string; score: number; artwork: Artwork; url: string }) => void;
}

export function CustomChallengeModal({
  defaultScore,
  onClose,
  onGenerated,
}: CustomChallengeModalProps) {
  const [name, setName] = useState("Picasso");
  const [selectedArtId, setSelectedArtId] = useState(ARCHIVE_ARTWORKS[0].id);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);

  const selectedArt =
    ARCHIVE_ARTWORKS.find((a) => a.id === selectedArtId) ?? ARCHIVE_ARTWORKS[0];
  const score = Math.max(5000, Math.round(defaultScore || 42500));

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || "Forger";
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://forger.app";
    const url = `${origin}/?challenge=${encodeURIComponent(
      cleanName
    )}&score=${score}&art=${encodeURIComponent(selectedArt.id)}`;

    try {
      await navigator.clipboard?.writeText(url);
    } catch {
      // ignore clipboard errors
    }

    setGeneratedUrl(url);
    onGenerated({ name: cleanName, score, artwork: selectedArt, url });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create Custom Friend Challenge"
      className="absolute inset-0 z-40 flex items-center justify-center bg-gallery/90 p-3 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-[380px] max-h-full overflow-y-auto">
        <PixelFrame variant="velvet" corners className="p-4 bg-velvet">
          <div className="flex items-start justify-between gap-2 border-b-2 border-gold-dim pb-2">
            <div>
              <h2 className="font-pixel text-[11px] text-gold">
                CUSTOM 1v1 CHALLENGE
              </h2>
              <p className="mt-1 font-mono text-[10px] text-cream/75">
                Pick any Archive painting &amp; dare a friend to beat your heist.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close custom challenge builder"
              className="font-pixel text-[10px] text-cream/70 hover:text-crimson cursor-pointer"
            >
              [X]
            </button>
          </div>

          <form onSubmit={(e) => void handleCreate(e)} className="mt-3 flex flex-col gap-3">
            <div>
              <label
                htmlFor="challenger-name"
                className="block font-pixel text-[8px] text-gold uppercase mb-1"
              >
                YOUR FORGER ALIAS
              </label>
              <input
                id="challenger-name"
                type="text"
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border-2 border-gold bg-velvet-deep px-2.5 py-2 font-mono text-xs font-bold text-cream focus:outline-none focus:border-cream"
              />
            </div>

            <div>
              <p className="font-pixel text-[8px] text-gold uppercase mb-1.5">
                SELECT ARCHIVE MASTERPIECE
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {ARCHIVE_ARTWORKS.map((art) => {
                  const active = art.id === selectedArtId;
                  return (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => setSelectedArtId(art.id)}
                      className={`p-1.5 border-2 text-left cursor-pointer ${
                        active
                          ? "border-gold bg-gold text-ink"
                          : "border-gold-dim/60 bg-velvet-deep text-cream/85 hover:border-gold"
                      }`}
                    >
                      <p className="font-pixel text-[7px] leading-snug truncate">
                        {art.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {generatedUrl && (
              <div className="bg-cream text-ink p-2 border-2 border-gold-dim">
                <p className="font-pixel text-[7px] uppercase text-crimson">
                  COPIED TO CLIPBOARD:
                </p>
                <p className="mt-1 font-mono text-[10px] break-all font-bold">
                  {generatedUrl}
                </p>
              </div>
            )}

            <PixelButton type="submit" variant="gold" size="md" fullWidth>
              [ GENERATE &amp; COPY 1v1 LINK ]
            </PixelButton>
          </form>
        </PixelFrame>
      </div>
    </div>
  );
}
