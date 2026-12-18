import type { Artwork } from "@/data/artworks";

export type GameMode = "daily" | "archive" | "rematch";

export type GamePhase =
  | "splash"
  | "memorize"
  | "draw"
  | "curating"
  | "results";

export type BrushSizeKey = "S" | "M" | "L";
export type DrawTool = "brush" | "fill";
export type PlaqueFrameStyle = "bronze" | "gold" | "interpol";
export type PaywallTrigger =
  | "rematch"
  | "archive"
  | "forensics"
  | "frame"
  | "challenge";

export const BRUSH_PIXEL_SIZES: Record<BrushSizeKey, number> = {
  S: 6,
  M: 10,
  L: 16,
};

export interface PixelBrushStroke {
  kind: "brush";
  color: string;
  size: number;
  blocks: Array<{ x: number; y: number }>;
}

export interface PixelFillAction {
  kind: "fill";
  color: string;
  x: number;
  y: number;
}

export type PixelStroke = PixelBrushStroke | PixelFillAction;

export interface PeekTelemetry {
  peekAllocatedSec: number;
  peekActualMs: number;
  peekSkipped: boolean;
}

export interface RoundSubmission {
  roundIndex: number; // 0-based
  artwork: Artwork;
  telemetry: PeekTelemetry;
  strokeCount: number;
  colorCount: number;
  paintedBlocks: number;
  isBlank: boolean;
  drawElapsedMs: number;
  compositeDataUrl: string;
}

export interface RoundAppraisal {
  artworkId: string;
  title: string;
  valuationUsd: number;
  criticRoast: string;
  personaName: string;
  personaStamp: string;
  proportionScore: number; // 0-100
  colorMatchScore: number; // 0-100
  chaosScore: number; // 0-100
  isGraffiti: boolean;
  isNsfw: boolean;
  confiscated: boolean;
  isBlank: boolean;
  usedVisionAi: boolean;
}

export interface AppraisalResponse {
  totalValuationUsd: number;
  curatorHeadline: string;
  globalPercentile: number;
  topPercent: number;
  percentileLabel: string;
  source: "gemini" | "fallback";
  latencyMs: number;
  estimatedCostUsd: number;
  rounds: RoundAppraisal[];
}

export interface MuseumWallEntry {
  id: string;
  artworkId: string;
  title: string;
  valuationUsd: number;
  personaStamp: string;
  criticRoast: string;
  compositeDataUrl: string;
  confiscated: boolean;
  createdAt: string;
}

/**
 * Escalating peek timer:
 * - Daily Round 1 (Easy): 5s
 * - Daily Round 2 (Medium): 4s
 * - Daily Round 3 (Boss): 3s
 * - Single-round Archive / Rematch: 5s
 */
export function getPeekDurationSec(
  mode: GameMode,
  roundIndex: number
): number {
  if (mode === "archive" || mode === "rematch") return 5;
  const schedule = [5, 4, 3];
  return schedule[roundIndex] ?? 3;
}

export function formatUsd(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "$0.00";
  if (amount < 100 && !Number.isInteger(amount)) {
    return `$${amount.toFixed(2)}`;
  }
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}
