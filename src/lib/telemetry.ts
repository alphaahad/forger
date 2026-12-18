export type TelemetryEventName =
  | "heist_started"
  | "peek_completed"
  | "round_submitted"
  | "appraisal_completed"
  | "guardrail_triggered"
  | "share_plaque_exported"
  | "challenge_link_copied"
  | "paywall_viewed"
  | "ppp_region_toggled"
  | "checkout_completed"
  | "vault_key_restored";

export interface TelemetryEvent {
  id: string;
  timestamp: string;
  event: TelemetryEventName;
  properties: Record<string, unknown>;
  latencyMs?: number;
  estCostUsd?: number;
}

export function createTelemetryEvent(
  event: TelemetryEventName,
  properties: Record<string, unknown> = {},
  meta?: { latencyMs?: number; estCostUsd?: number }
): TelemetryEvent {
  const now = new Date();
  const timestamp = now.toTimeString().slice(0, 8);
  return {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp,
    event,
    properties,
    latencyMs: meta?.latencyMs,
    estCostUsd: meta?.estCostUsd,
  };
}
