"use client";

import { useState, type FormEvent } from "react";
import { DEMO_VAULT_KEY, restoreVaultKey } from "@/lib/storage";
import { PixelFrame } from "@/components/ui/PixelFrame";
import { PixelButton } from "@/components/ui/PixelButton";

interface RestorePassModalProps {
  onClose: () => void;
  onRestored: (vaultKey: string) => void;
}

export function RestorePassModal({
  onClose,
  onRestored,
}: RestorePassModalProps) {
  const [inputKey, setInputKey] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = restoreVaultKey(inputKey);
    if (!res.ok) {
      setError(res.error ?? "Invalid Vault Key.");
      return;
    }
    setError(null);
    onRestored(res.normalizedKey);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Restore Museum Pass with Vault Key"
      className="absolute inset-0 z-40 flex items-center justify-center bg-gallery/90 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-[360px]">
        <PixelFrame variant="velvet" corners className="p-4 bg-velvet">
          <div className="flex items-start justify-between gap-2 border-b-2 border-gold-dim pb-2">
            <div>
              <h2 className="font-pixel text-[11px] text-gold">
                RESTORE PASS
              </h2>
              <p className="mt-1 font-mono text-[11px] text-cream/75">
                Enter your 6-char Vault Key — no login required.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close restore modal"
              className="font-pixel text-[10px] text-cream/70 hover:text-crimson cursor-pointer"
            >
              [X]
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-3">
            <div>
              <label
                htmlFor="vault-key-input"
                className="block font-pixel text-[8px] text-gold uppercase mb-1.5"
              >
                VAULT KEY
              </label>
              <input
                id="vault-key-input"
                type="text"
                value={inputKey}
                onChange={(e) => {
                  setInputKey(e.target.value.toUpperCase());
                  if (error) setError(null);
                }}
                placeholder={DEMO_VAULT_KEY}
                autoComplete="off"
                className="w-full border-2 border-gold bg-velvet-deep px-3 py-2.5 font-pixel text-xs tracking-[0.14em] text-cream placeholder:text-cream/35 focus:outline-none focus:border-cream"
              />
              {error && (
                <p className="mt-1.5 font-mono text-[11px] font-bold text-crimson">
                  {error}
                </p>
              )}
              <p className="mt-1.5 font-mono text-[10px] text-cream/55">
                Reviewer demo key:{" "}
                <button
                  type="button"
                  onClick={() => {
                    setInputKey(DEMO_VAULT_KEY);
                    setError(null);
                  }}
                  className="text-gold underline cursor-pointer"
                >
                  {DEMO_VAULT_KEY}
                </button>
              </p>
            </div>

            <PixelButton type="submit" variant="gold" size="md" fullWidth>
              [ UNLOCK WITH VAULT KEY ]
            </PixelButton>
          </form>
        </PixelFrame>
      </div>
    </div>
  );
}
