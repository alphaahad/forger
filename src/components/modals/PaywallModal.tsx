"use client";

import { useState } from "react";
import { mintVaultKey } from "@/lib/storage";
import type { PaywallTrigger } from "@/types/game";
import { PixelFrame } from "@/components/ui/PixelFrame";
import { PixelButton } from "@/components/ui/PixelButton";

export type PppRegion = "US" | "IN";
export type PlanId = "biweekly" | "monthly" | "annual";

interface PlanOption {
  id: PlanId;
  name: string;
  badge?: string;
  prices: Record<PppRegion, string>;
  subtext: string;
}

const PLANS: PlanOption[] = [
  {
    id: "biweekly",
    name: "Bi-Weekly Pass",
    prices: { US: "$2.49 / 2 wks", IN: "₹59 / 2 wks" },
    subtext: "Full Archive + Rematches + Forensics",
  },
  {
    id: "monthly",
    name: "Monthly Pass",
    prices: { US: "$3.49 / mo", IN: "₹99 / mo" },
    subtext: "Unlimited Heists + Pro Pigments",
  },
  {
    id: "annual",
    name: "Annual Collector Pass",
    badge: "BEST VALUE",
    prices: { US: "$22.99 / yr", IN: "₹599 / yr" },
    subtext: "Save 45% • All Frames & Museum Wall",
  },
];

const DEFAULT_TRIGGER_HEADLINES: Record<PaywallTrigger, string> = {
  rematch: "UNLOCK INSTANT REMATCHES + PRO STUDIO",
  archive: "UNLOCK THE FULL 6+ MASTERPIECE ARCHIVE",
  forensics: "UNLOCK CURATOR'S FORENSICS + SLIDER",
  frame: "UNLOCK GILDED & INTERPOL PLAQUE FRAMES",
  challenge: "UNLOCK CUSTOM 1v1 FRIEND CHALLENGES",
};

interface PaywallModalProps {
  trigger: PaywallTrigger;
  headline?: string;
  onClose: () => void;
  onRegionToggle: (region: PppRegion) => void;
  onCheckoutComplete: (payload: {
    planId: PlanId;
    region: PppRegion;
    priceLabel: string;
    vaultKey: string;
    trigger: PaywallTrigger;
  }) => void;
  onNotify: (msg: string) => void;
}

export function PaywallModal({
  trigger,
  headline,
  onClose,
  onRegionToggle,
  onCheckoutComplete,
  onNotify,
}: PaywallModalProps) {
  const [region, setRegion] = useState<PppRegion>("US");
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("annual");
  const [mintedKey, setMintedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const activePlan = PLANS.find((p) => p.id === selectedPlan) ?? PLANS[2];
  const displayHeadline = headline || DEFAULT_TRIGGER_HEADLINES[trigger];

  const handleRegionChange = (next: PppRegion) => {
    if (next === region) return;
    setRegion(next);
    onRegionToggle(next);
  };

  const handleExpressCheckout = () => {
    const key = mintVaultKey(selectedPlan);
    setMintedKey(key);
    onCheckoutComplete({
      planId: selectedPlan,
      region,
      priceLabel: activePlan.prices[region],
      vaultKey: key,
      trigger,
    });
  };

  const handleCopyKey = async () => {
    if (!mintedKey) return;
    try {
      await navigator.clipboard?.writeText(mintedKey);
    } catch {
      // ignore clipboard errors
    }
    setCopied(true);
    onNotify(`Vault Key ${mintedKey} copied!`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="FORGER Museum Pass Paywall"
      className="absolute inset-0 z-40 flex items-center justify-center bg-gallery/92 p-3 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-[396px] max-h-full overflow-y-auto">
        <PixelFrame variant="velvet" corners className="p-4 bg-velvet">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b-2 border-gold-dim pb-2.5">
            <div className="min-w-0">
              <span className="inline-block bg-velvet-crimson border border-gold px-1.5 py-0.5 font-pixel text-[7px] text-cream uppercase">
                COLLECTOR PASS • NO LOGIN
              </span>
              <h2 className="mt-1.5 font-pixel text-[10px] sm:text-[11px] leading-relaxed text-gold-bright uppercase">
                {displayHeadline}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close paywall"
              className="font-pixel text-[10px] text-cream/70 hover:text-crimson cursor-pointer shrink-0"
            >
              [X]
            </button>
          </div>

          {!mintedKey ? (
            <div className="mt-3 flex flex-col gap-3">
              {/* Live Geo-PPP Region Toggle */}
              <div className="flex items-center justify-between gap-2 bg-velvet-deep border-2 border-gold-dim p-1.5">
                <span className="font-mono text-[10px] font-bold text-cream/70 pl-1">
                  REGION PPP:
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleRegionChange("US")}
                    className={`px-2 py-1 font-mono text-[11px] font-bold cursor-pointer border-2 ${
                      region === "US"
                        ? "border-gold-bright bg-gold text-ink"
                        : "border-gold-dim/50 bg-velvet text-cream/80"
                    }`}
                  >
                    🇺🇸 US USD
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRegionChange("IN")}
                    className={`px-2 py-1 font-mono text-[11px] font-bold cursor-pointer border-2 ${
                      region === "IN"
                        ? "border-gold-bright bg-gold text-ink"
                        : "border-gold-dim/50 bg-velvet text-cream/80"
                    }`}
                  >
                    🇮🇳 India INR
                  </button>
                </div>
              </div>

              {/* 3 Pricing Tiers */}
              <div className="flex flex-col gap-2">
                {PLANS.map((plan) => {
                  const isSelected = plan.id === selectedPlan;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlan(plan.id)}
                      className={`relative w-full text-left p-2.5 border-2 cursor-pointer transition-colors ${
                        isSelected
                          ? "border-gold-bright bg-velvet-deep shadow-[inset_0_0_0_1px_#f5c542]"
                          : "border-gold-dim/50 bg-velvet-deep/60 hover:border-gold-dim"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-pixel text-[9px] text-cream">
                            {plan.name}
                          </span>
                          {plan.badge && (
                            <span className="bg-crimson px-1.5 py-0.5 font-pixel text-[7px] text-cream uppercase">
                              {plan.badge}
                            </span>
                          )}
                        </div>
                        <span className="font-pixel text-[10px] text-gold-bright shrink-0">
                          {plan.prices[region]}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-cream/65">
                        {plan.subtext}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Simulated Stripe Express Checkout */}
              <div className="flex flex-col gap-2 pt-1">
                <PixelButton
                  variant="gold"
                  size="md"
                  fullWidth
                  onClick={handleExpressCheckout}
                >
                  [ STRIPE EXPRESS • {activePlan.prices[region]} ]
                </PixelButton>

                <div className="flex items-center justify-center gap-2 font-mono text-[10px] text-cream/75">
                  <span className="border border-gold-dim/60 bg-velvet-deep px-1.5 py-0.5">
                    Apple Pay
                  </span>
                  <span className="border border-gold-dim/60 bg-velvet-deep px-1.5 py-0.5">
                    Google Pay
                  </span>
                  <span className="border border-gold-dim/60 bg-velvet-deep px-1.5 py-0.5">
                    {region === "IN" ? "UPI Instant" : "Card / Link"}
                  </span>
                </div>

                <p className="text-center font-mono text-[10px] text-cream/55">
                  Zero account required. Instant Vault Key minted on checkout.
                </p>
              </div>
            </div>
          ) : (
            /* Vault Key Receipt View */
            <div className="mt-3 flex flex-col gap-3 text-center">
              <PixelFrame variant="cream" compact className="p-3.5">
                <p className="font-pixel text-[9px] text-ink uppercase">
                  PASS UNLOCKED • YOUR VAULT KEY
                </p>
                <p className="mt-2 font-pixel text-base tracking-[0.16em] text-crimson">
                  {mintedKey}
                </p>
                <p className="mt-2 font-mono text-[11px] font-bold text-ink/80">
                  Saved to this device &amp; emailed to your receipt
                </p>
              </PixelFrame>

              <PixelButton
                variant="velvet"
                size="sm"
                fullWidth
                onClick={() => void handleCopyKey()}
              >
                {copied ? "[ ✓ VAULT KEY COPIED ]" : "[ COPY VAULT KEY ]"}
              </PixelButton>

              <PixelButton
                variant="gold"
                size="md"
                fullWidth
                onClick={onClose}
              >
                [ CONTINUE WITH PASS ]
              </PixelButton>
            </div>
          )}
        </PixelFrame>
      </div>
    </div>
  );
}
