"use client";

import { useCallback, useEffect, useState } from "react";
import { DAILY_ARTWORKS, type Artwork } from "@/data/artworks";
import {
  getPeekDurationSec,
  type AppraisalResponse,
  type GameMode,
  type GamePhase,
  type PeekTelemetry,
  type RoundSubmission,
} from "@/types/game";
import {
  appendLocalSessionScore,
  getActiveVaultKey,
  getStoredStreak,
  isPassUnlocked,
  recordDailyHeistStreak,
} from "@/lib/storage";
import {
  createTelemetryEvent,
  type TelemetryEvent,
  type TelemetryEventName,
} from "@/lib/telemetry";
import { MuseumShell } from "@/components/shell/MuseumShell";
import { TelemetryDrawer } from "@/components/shell/TelemetryDrawer";
import {
  SplashScreen,
  type ChallengeParams,
} from "@/components/screens/SplashScreen";
import { MemorizeScreen } from "@/components/screens/MemorizeScreen";
import {
  DrawScreen,
  type DrawSubmitResult,
} from "@/components/screens/DrawScreen";
import { CuratorScreen } from "@/components/screens/CuratorScreen";
import { VerdictScreen } from "@/components/screens/VerdictScreen";
import { PaywallModal, type PlanId, type PppRegion } from "@/components/modals/PaywallModal";
import { RestorePassModal } from "@/components/modals/RestorePassModal";
import { ArchiveGalleryModal } from "@/components/modals/ArchiveGalleryModal";
import { CustomChallengeModal } from "@/components/modals/CustomChallengeModal";

type ActiveModal = "none" | "paywall" | "restore" | "archive" | "customChallenge";

interface ForgerGameProps {
  challenge?: ChallengeParams;
}

export function ForgerGame({ challenge }: ForgerGameProps) {
  const [phase, setPhase] = useState<GamePhase>("splash");
  const [mode, setMode] = useState<GameMode>("daily");
  const [queue, setQueue] = useState<Artwork[]>(DAILY_ARTWORKS);
  const [roundIndex, setRoundIndex] = useState<number>(0);
  const [currentPeekTelemetry, setCurrentPeekTelemetry] =
    useState<PeekTelemetry | null>(null);
  const [submissions, setSubmissions] = useState<RoundSubmission[]>([]);
  const [appraisal, setAppraisal] = useState<AppraisalResponse | null>(null);

  const [streak, setStreak] = useState<number>(0);
  const [passUnlocked, setPassUnlocked] = useState<boolean>(false);
  const [activeVaultKey, setActiveVaultKey] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>("none");
  const [toast, setToast] = useState<string | null>(null);
  const [telemetryEvents, setTelemetryEvents] = useState<TelemetryEvent[]>([]);

  // Hydrate persistent client state on mount
  useEffect(() => {
    setStreak(getStoredStreak());
    setPassUnlocked(isPassUnlocked());
    setActiveVaultKey(getActiveVaultKey());
  }, []);

  // Auto-dismiss toasts after 4.5s
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const logEvent = useCallback(
    (
      event: TelemetryEventName,
      properties: Record<string, unknown> = {},
      meta?: { latencyMs?: number; estCostUsd?: number }
    ) => {
      const entry = createTelemetryEvent(event, properties, meta);
      setTelemetryEvents((prev) => [entry, ...prev].slice(0, 60));
    },
    []
  );

  const currentArtwork = queue[roundIndex] ?? DAILY_ARTWORKS[0];
  const peekAllocatedSec = getPeekDurationSec(mode, roundIndex);

  const startDailyHeist = useCallback(() => {
    setActiveModal("none");
    setMode("daily");
    setQueue(DAILY_ARTWORKS);
    setRoundIndex(0);
    setSubmissions([]);
    setCurrentPeekTelemetry(null);
    setAppraisal(null);
    setPhase("memorize");
    logEvent("heist_started", {
      mode: "daily",
      rounds: DAILY_ARTWORKS.length,
      artworks: DAILY_ARTWORKS.map((a) => a.id),
    });
  }, [logEvent]);

  const startArchiveRound = useCallback(
    (artwork: Artwork) => {
      setActiveModal("none");
      setMode("archive");
      setQueue([artwork]);
      setRoundIndex(0);
      setSubmissions([]);
      setCurrentPeekTelemetry(null);
      setAppraisal(null);
      setPhase("memorize");
      logEvent("heist_started", {
        mode: "archive",
        rounds: 1,
        artworks: [artwork.id],
      });
    },
    [logEvent]
  );

  const handlePeekComplete = useCallback(
    (telemetry: PeekTelemetry) => {
      setCurrentPeekTelemetry(telemetry);
      setPhase("draw");
      logEvent("peek_completed", {
        round: roundIndex + 1,
        artworkId: currentArtwork.id,
        allocatedSec: telemetry.peekAllocatedSec,
        actualMs: telemetry.peekActualMs,
        skipped: telemetry.peekSkipped,
      });
    },
    [currentArtwork.id, logEvent, roundIndex]
  );

  const handleDrawSubmit = useCallback(
    (result: DrawSubmitResult) => {
      const fallbackTelemetry: PeekTelemetry = currentPeekTelemetry ?? {
        peekAllocatedSec,
        peekActualMs: peekAllocatedSec * 1000,
        peekSkipped: false,
      };

      const roundSubmission: RoundSubmission = {
        roundIndex,
        artwork: currentArtwork,
        telemetry: fallbackTelemetry,
        strokeCount: result.strokeCount,
        colorCount: result.colorCount,
        paintedBlocks: result.paintedBlocks,
        isBlank: result.isBlank,
        drawElapsedMs: result.drawElapsedMs,
        compositeDataUrl: result.compositeDataUrl,
      };

      logEvent(
        "round_submitted",
        {
          round: roundIndex + 1,
          artworkId: currentArtwork.id,
          strokeCount: result.strokeCount,
          colorCount: result.colorCount,
          paintedBlocks: result.paintedBlocks,
          isBlank: result.isBlank,
        },
        { latencyMs: result.drawElapsedMs }
      );

      const updatedSubmissions = [...submissions, roundSubmission];
      setSubmissions(updatedSubmissions);
      setCurrentPeekTelemetry(null);

      if (roundIndex + 1 < queue.length) {
        setRoundIndex((prev) => prev + 1);
        setPhase("memorize");
      } else {
        setPhase("curating");
      }
    },
    [
      currentArtwork,
      currentPeekTelemetry,
      logEvent,
      peekAllocatedSec,
      queue.length,
      roundIndex,
      submissions,
    ]
  );

  const handleAppraisalComplete = useCallback(
    (res: AppraisalResponse) => {
      setAppraisal(res);
      appendLocalSessionScore(res.totalValuationUsd);
      const nextStreak = recordDailyHeistStreak();
      setStreak(nextStreak);

      logEvent(
        "appraisal_completed",
        {
          provider: res.provider,
          totalValuationUsd: res.totalValuationUsd,
          globalPercentile: res.globalPercentile,
          roundsCount: res.rounds.length,
        },
        {
          latencyMs: res.latencyMs,
          estCostUsd: res.estimatedCostUsd,
        }
      );

      // Log guardrail_triggered if any round hit blank, graffiti, or NSFW confiscation
      for (const r of res.rounds) {
        if (r.isBlank || r.isGraffiti || r.isNsfw || r.confiscated) {
          logEvent("guardrail_triggered", {
            artworkId: r.artworkId,
            reason: r.isNsfw
              ? "nsfw_confiscated"
              : r.isGraffiti
                ? "anti_graffiti"
                : "blank_canvas",
            valuationUsd: r.valuationUsd,
          });
        }
      }

      setPhase("results");
    },
    [logEvent]
  );

  const openPaywall = useCallback(
    (source: string) => {
      setActiveModal("paywall");
      logEvent("paywall_viewed", { source });
    },
    [logEvent]
  );

  const handleOpenArchiveOrPaywall = useCallback(() => {
    if (passUnlocked) {
      setActiveModal("archive");
    } else {
      openPaywall("verdict_archive_cta");
    }
  }, [openPaywall, passUnlocked]);

  const handleOpenCustomChallengeOrPaywall = useCallback(() => {
    if (passUnlocked) {
      setActiveModal("customChallenge");
    } else {
      openPaywall("verdict_custom_challenge_cta");
    }
  }, [openPaywall, passUnlocked]);

  const handleCheckoutComplete = useCallback(
    ({
      planId,
      region,
      priceLabel,
      vaultKey,
    }: {
      planId: PlanId;
      region: PppRegion;
      priceLabel: string;
      vaultKey: string;
    }) => {
      setPassUnlocked(true);
      setActiveVaultKey(vaultKey);
      logEvent("checkout_completed", {
        planId,
        region,
        priceLabel,
        vaultKey,
      });
      setToast(`Vault unlocked! Key ${vaultKey} saved to this device.`);
    },
    [logEvent]
  );

  const handleVaultKeyRestored = useCallback(
    (vaultKey: string) => {
      setPassUnlocked(true);
      setActiveVaultKey(vaultKey);
      setActiveModal("none");
      logEvent("vault_key_restored", { vaultKey });
      setToast(`Pass restored with ${vaultKey}! Archive unlocked.`);
    },
    [logEvent]
  );

  const handlePlayAgain = useCallback(() => {
    if (mode === "archive" && queue[0]) {
      startArchiveRound(queue[0]);
    } else {
      startDailyHeist();
    }
  }, [mode, queue, startArchiveRound, startDailyHeist]);

  return (
    <MuseumShell
      streak={streak}
      externalToast={toast}
      onDismissExternalToast={() => setToast(null)}
      telemetrySlot={
        <TelemetryDrawer
          events={telemetryEvents}
          onClear={() => setTelemetryEvents([])}
        />
      }
    >
      {phase === "splash" && (
        <SplashScreen
          challenge={challenge}
          passUnlocked={passUnlocked}
          activeVaultKey={activeVaultKey}
          onStartDaily={startDailyHeist}
          onStartArchive={startArchiveRound}
          onOpenArchive={() => setActiveModal("archive")}
          onRestorePass={() => setActiveModal("restore")}
        />
      )}

      {phase === "memorize" && (
        <MemorizeScreen
          key={`memorize-${currentArtwork.id}-${roundIndex}`}
          artwork={currentArtwork}
          mode={mode}
          roundIndex={roundIndex}
          totalRounds={queue.length}
          peekAllocatedSec={peekAllocatedSec}
          onComplete={handlePeekComplete}
        />
      )}

      {phase === "draw" && (
        <DrawScreen
          key={`draw-${currentArtwork.id}-${roundIndex}`}
          artwork={currentArtwork}
          mode={mode}
          roundIndex={roundIndex}
          totalRounds={queue.length}
          onSubmit={handleDrawSubmit}
        />
      )}

      {phase === "curating" && (
        <CuratorScreen
          submissions={submissions}
          onComplete={handleAppraisalComplete}
        />
      )}

      {phase === "results" && appraisal && (
        <VerdictScreen
          submissions={submissions}
          appraisal={appraisal}
          streak={streak}
          passUnlocked={passUnlocked}
          onNotify={setToast}
          onSharePlaqueExported={(artworkId, method) =>
            logEvent("share_plaque_exported", {
              artworkId,
              method,
              resolution: "1080x1920",
            })
          }
          onChallengeLinkCopied={(artworkId, score) =>
            logEvent("challenge_link_copied", {
              artworkId,
              score,
              source: "verdict_quick_challenge",
            })
          }
          onOpenArchiveOrPaywall={handleOpenArchiveOrPaywall}
          onOpenCustomChallengeOrPaywall={handleOpenCustomChallengeOrPaywall}
          onPlayAgain={handlePlayAgain}
          onBackToLobby={() => setPhase("splash")}
        />
      )}

      {/* Modals */}
      {activeModal === "paywall" && (
        <PaywallModal
          onClose={() => setActiveModal("none")}
          onRegionToggle={(region) =>
            logEvent("ppp_region_toggled", { region })
          }
          onCheckoutComplete={handleCheckoutComplete}
          onNotify={setToast}
        />
      )}

      {activeModal === "restore" && (
        <RestorePassModal
          onClose={() => setActiveModal("none")}
          onRestored={handleVaultKeyRestored}
        />
      )}

      {activeModal === "archive" && (
        <ArchiveGalleryModal
          onClose={() => setActiveModal("none")}
          onSelectArtwork={startArchiveRound}
        />
      )}

      {activeModal === "customChallenge" && (
        <CustomChallengeModal
          defaultScore={appraisal?.totalValuationUsd ?? 42500}
          onClose={() => setActiveModal("none")}
          onGenerated={({ name, score, artwork }) => {
            logEvent("challenge_link_copied", {
              artworkId: artwork.id,
              score,
              challengerName: name,
              source: "custom_challenge_builder",
            });
            setToast("Custom 1v1 Challenge link copied!");
          }}
        />
      )}
    </MuseumShell>
  );
}
