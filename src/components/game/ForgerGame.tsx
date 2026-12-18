"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DAILY_ARTWORKS, type Artwork } from "@/data/artworks";
import {
  getPeekDurationSec,
  type AppraisalResponse,
  type GameMode,
  type GamePhase,
  type MuseumWallEntry,
  type PaywallTrigger,
  type PeekTelemetry,
  type RoundSubmission,
} from "@/types/game";
import {
  appendLocalSessionScore,
  getActiveVaultKey,
  getMuseumWall,
  getStoredStreak,
  isPassUnlocked,
  recordDailyHeistStreak,
  resetDemoStorage,
  saveMuseumWallEntries,
} from "@/lib/storage";
import {
  createTelemetryEvent,
  type TelemetryEvent,
  type TelemetryEventName,
} from "@/lib/telemetry";
import { soundEngine } from "@/lib/sound";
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
import {
  PaywallModal,
  type PlanId,
  type PppRegion,
} from "@/components/modals/PaywallModal";
import { RestorePassModal } from "@/components/modals/RestorePassModal";
import { ArchiveGalleryModal } from "@/components/modals/ArchiveGalleryModal";
import { CustomChallengeModal } from "@/components/modals/CustomChallengeModal";
import { MuseumWallModal } from "@/components/modals/MuseumWallModal";

type ActiveModal =
  | "none"
  | "paywall"
  | "restore"
  | "archive"
  | "customChallenge"
  | "museumWall";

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
  const [museumWall, setMuseumWall] = useState<MuseumWallEntry[]>([]);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const [activeModal, setActiveModal] = useState<ActiveModal>("none");
  const [paywallContext, setPaywallContext] = useState<{
    trigger: PaywallTrigger;
    headline?: string;
  }>({ trigger: "archive" });

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [telemetryEvents, setTelemetryEvents] = useState<TelemetryEvent[]>([]);

  // Hydrate persistent client state on mount
  useEffect(() => {
    setStreak(getStoredStreak());
    setPassUnlocked(isPassUnlocked());
    setActiveVaultKey(getActiveVaultKey());
    setMuseumWall(getMuseumWall());
  }, []);

  const showToast = useCallback((message: string, durationMs = 4000) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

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

  const handleToggleMute = useCallback(() => {
    const next = soundEngine.toggleMute();
    setIsMuted(next);
  }, []);

  const currentArtwork = queue[roundIndex] ?? DAILY_ARTWORKS[0];
  const peekAllocatedSec = getPeekDurationSec(mode, roundIndex);

  const startDailyHeist = useCallback(() => {
    soundEngine.unlock();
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

  const startSingleArtwork = useCallback(
    (artwork: Artwork, singleMode: "archive" | "rematch") => {
      soundEngine.unlock();
      setActiveModal("none");
      setMode(singleMode);
      setQueue([artwork]);
      setRoundIndex(0);
      setSubmissions([]);
      setCurrentPeekTelemetry(null);
      setAppraisal(null);
      setPhase(singleMode === "rematch" ? "draw" : "memorize");
      logEvent("heist_started", {
        mode: singleMode,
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
        peekSkipped: mode === "rematch",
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
      mode,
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

      // Persist completed forgeries to Personal Museum Wall
      const newWallEntries: MuseumWallEntry[] = submissions.map((sub, idx) => {
        const r = res.rounds[idx];
        return {
          id: `${Date.now()}-${sub.artwork.id}-${idx}`,
          artworkId: sub.artwork.id,
          title: sub.artwork.shortTitle,
          valuationUsd: r?.valuationUsd ?? 0,
          personaStamp: r?.personaStamp ?? "FORGED",
          criticRoast: r?.criticRoast ?? "",
          compositeDataUrl: sub.compositeDataUrl,
          confiscated: Boolean(r?.confiscated),
          createdAt: new Date().toISOString(),
        };
      });
      setMuseumWall(saveMuseumWallEntries(newWallEntries));

      logEvent(
        "appraisal_completed",
        {
          source: res.source,
          totalValuationUsd: res.totalValuationUsd,
          globalPercentile: res.globalPercentile,
          roundsCount: res.rounds.length,
        },
        {
          latencyMs: res.latencyMs,
          estCostUsd: res.estimatedCostUsd,
        }
      );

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
    [logEvent, submissions]
  );

  const openPaywall = useCallback(
    (trigger: PaywallTrigger, headline?: string) => {
      setPaywallContext({ trigger, headline });
      setActiveModal("paywall");
      logEvent("paywall_viewed", { trigger });
    },
    [logEvent]
  );

  const handleOpenCustomChallenge = useCallback(() => {
    if (passUnlocked) {
      setActiveModal("customChallenge");
    } else {
      openPaywall("challenge", "UNLOCK CUSTOM 1v1 FRIEND CHALLENGES");
    }
  }, [openPaywall, passUnlocked]);

  const handleCheckoutComplete = useCallback(
    ({
      planId,
      region,
      priceLabel,
      vaultKey,
      trigger,
    }: {
      planId: PlanId;
      region: PppRegion;
      priceLabel: string;
      vaultKey: string;
      trigger: PaywallTrigger;
    }) => {
      setPassUnlocked(true);
      setActiveVaultKey(vaultKey);
      logEvent("checkout_completed", {
        planId,
        region,
        priceLabel,
        vaultKey,
        trigger,
      });
      showToast(`Vault unlocked! Key ${vaultKey} saved to this device.`);
    },
    [logEvent, showToast]
  );

  const handleVaultKeyRestored = useCallback(
    (vaultKey: string) => {
      setPassUnlocked(true);
      setActiveVaultKey(vaultKey);
      setActiveModal("none");
      logEvent("vault_key_restored", { vaultKey });
      showToast(`Pass restored with ${vaultKey}! All Pro tools unlocked.`);
    },
    [logEvent, showToast]
  );

  const handleResetDemo = useCallback(() => {
    soundEngine.stopDrawLoop();
    soundEngine.stopCuratorMotif();
    resetDemoStorage();
    setStreak(0);
    setPassUnlocked(false);
    setActiveVaultKey(null);
    setMuseumWall([]);
    setActiveModal("none");
    setSubmissions([]);
    setAppraisal(null);
    setTelemetryEvents([]);
    setPhase("splash");
    showToast("Demo reset! Streak, Pass, and Museum Wall cleared.", 2500);
  }, [showToast]);

  const handlePlayAgain = useCallback(() => {
    if ((mode === "archive" || mode === "rematch") && queue[0]) {
      startSingleArtwork(queue[0], "archive");
    } else {
      startDailyHeist();
    }
  }, [mode, queue, startDailyHeist, startSingleArtwork]);

  return (
    <MuseumShell
      streak={streak}
      isMuted={isMuted}
      onToggleMute={handleToggleMute}
      externalToast={toast}
      onDismissExternalToast={() => setToast(null)}
      telemetrySlot={
        <TelemetryDrawer
          events={telemetryEvents}
          appraisalSource={appraisal?.source ?? null}
          onClear={() => setTelemetryEvents([])}
          onResetDemo={handleResetDemo}
        />
      }
    >
      {phase === "splash" && (
        <SplashScreen
          challenge={challenge}
          passUnlocked={passUnlocked}
          activeVaultKey={activeVaultKey}
          onStartDaily={startDailyHeist}
          onStartArchive={(art) => startSingleArtwork(art, "archive")}
          onOpenArchive={() => setActiveModal("archive")}
          onRestorePass={() => setActiveModal("restore")}
          onResetDemo={handleResetDemo}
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
          key={`draw-${currentArtwork.id}-${roundIndex}-${mode}`}
          artwork={currentArtwork}
          mode={mode}
          roundIndex={roundIndex}
          totalRounds={queue.length}
          passUnlocked={passUnlocked}
          onNotify={showToast}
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
          museumWallCount={museumWall.length}
          onNotify={showToast}
          onSharePlaqueExported={(artworkId, method, frameStyle) =>
            logEvent("share_plaque_exported", {
              artworkId,
              method,
              frameStyle,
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
          onOpenPaywall={openPaywall}
          onRedeemPiece={(art) => startSingleArtwork(art, "rematch")}
          onStartArchiveArtwork={(art) => startSingleArtwork(art, "archive")}
          onOpenMuseumWall={() => setActiveModal("museumWall")}
          onOpenCustomChallenge={handleOpenCustomChallenge}
          onPlayAgain={handlePlayAgain}
          onBackToLobby={() => setPhase("splash")}
          onResetDemo={handleResetDemo}
        />
      )}

      {/* Modals */}
      {activeModal === "paywall" && (
        <PaywallModal
          trigger={paywallContext.trigger}
          headline={paywallContext.headline}
          onClose={() => setActiveModal("none")}
          onRegionToggle={(region) =>
            logEvent("ppp_region_toggled", { region })
          }
          onCheckoutComplete={handleCheckoutComplete}
          onNotify={showToast}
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
          onSelectArtwork={(art) => startSingleArtwork(art, "archive")}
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
            showToast("Custom 1v1 Challenge link copied!");
          }}
        />
      )}

      {activeModal === "museumWall" && (
        <MuseumWallModal
          entries={museumWall}
          onClose={() => setActiveModal("none")}
        />
      )}
    </MuseumShell>
  );
}
