"use client";

import { useMemo, useState } from "react";
import type { TelemetryEvent } from "@/lib/telemetry";

interface TelemetryDrawerProps {
  events: TelemetryEvent[];
  appraisalSource?: "gemini" | "fallback" | null;
  onClear: () => void;
  onResetDemo: () => void;
}

export function TelemetryDrawer({
  events,
  appraisalSource,
  onClear,
  onResetDemo,
}: TelemetryDrawerProps) {
  const [open, setOpen] = useState(false);

  const totalCostUsd = useMemo(
    () => events.reduce((sum, ev) => sum + (ev.estCostUsd ?? 0), 0),
    [events]
  );

  const latestLatencyMs = useMemo(() => {
    const withLatency = events.find((e) => typeof e.latencyMs === "number");
    return withLatency?.latencyMs ?? null;
  }, [events]);

  return (
    <aside
      aria-label="Live PostHog Telemetry Drawer"
      className="hidden lg:flex fixed top-4 right-4 bottom-4 z-30 flex-col items-end pointer-events-none"
    >
      {/* Toggle Pill */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="pointer-events-auto pixel-box-sm flex items-center gap-2 bg-velvet-deep px-3 py-2 text-gold-bright hover:bg-velvet cursor-pointer"
        style={
          {
            "--px-border": "#F4C95D",
            "--px-border-lo": "#9E7B22",
            "--px-hi": "rgba(255,228,158,0.12)",
            "--px-lo": "rgba(10,34,27,0.5)",
          } as React.CSSProperties
        }
      >
        <span className="inline-block h-2 w-2 bg-emerald-400 animate-pulse" />
        <span className="font-pixel text-[8px] tracking-wider uppercase">
          POSTHOG TELEMETRY ({events.length})
        </span>
        <span className="font-pixel text-[8px] text-cream/80">
          {open ? "▶" : "◀"}
        </span>
      </button>

      {/* Expandable Live Event Stream Panel */}
      {open && (
        <div className="pointer-events-auto mt-2 flex flex-1 min-h-0 w-[340px] flex-col bg-velvet-deep border-[3px] border-gold shadow-[0_8px_24px_rgba(0,0,0,0.75)] overflow-hidden">
          {/* Metrics Header */}
          <div className="shrink-0 border-b-2 border-gold-dim bg-velvet px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-pixel text-[8px] text-gold-bright uppercase">
                LIVE EVENT STREAM
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onResetDemo}
                  className="font-mono text-[10px] font-bold text-gold hover:text-cream cursor-pointer"
                >
                  [Reset Demo]
                </button>
                <button
                  type="button"
                  onClick={onClear}
                  className="font-mono text-[10px] font-bold text-cream/65 hover:text-crimson cursor-pointer"
                >
                  [CLEAR]
                </button>
              </div>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-1.5">
              <div className="bg-velvet-deep border border-gold-dim/60 px-2 py-1.5">
                <p className="font-mono text-[8px] text-cream/60">VISION COST</p>
                <p className="font-pixel text-[8px] text-gold-bright mt-0.5">
                  ${totalCostUsd.toFixed(3)}
                </p>
              </div>
              <div className="bg-velvet-deep border border-gold-dim/60 px-2 py-1.5">
                <p className="font-mono text-[8px] text-cream/60">LATENCY</p>
                <p className="font-pixel text-[8px] text-cream mt-0.5">
                  {latestLatencyMs !== null ? `${latestLatencyMs}ms` : "—"}
                </p>
              </div>
              <div className="bg-velvet-deep border border-gold-dim/60 px-2 py-1.5">
                <p className="font-mono text-[8px] text-cream/60">AI SOURCE</p>
                <p
                  className={`font-pixel text-[8px] mt-0.5 uppercase ${
                    appraisalSource === "gemini"
                      ? "text-emerald-300"
                      : "text-cream/85"
                  }`}
                >
                  {appraisalSource ?? "IDLE"}
                </p>
              </div>
            </div>
          </div>

          {/* Structured JSON Events Feed */}
          <div className="flex-1 overflow-y-auto p-2.5 flex flex-col gap-2">
            {events.length === 0 ? (
              <p className="py-6 text-center font-mono text-[11px] text-cream/50">
                Play a round to see live structured events...
              </p>
            ) : (
              events.map((ev) => (
                <div
                  key={ev.id}
                  className="border border-gold-dim/50 bg-gallery/90 p-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-[8px] text-gold-bright truncate">
                      {ev.event}
                    </span>
                    <span className="font-mono text-[9px] text-cream/55 shrink-0">
                      {ev.timestamp}
                    </span>
                  </div>

                  {(ev.latencyMs !== undefined || ev.estCostUsd !== undefined) && (
                    <div className="mt-1 flex items-center gap-2 font-mono text-[9px]">
                      {ev.latencyMs !== undefined && (
                        <span className="bg-velvet px-1 py-0.5 text-emerald-300">
                          {ev.latencyMs}ms
                        </span>
                      )}
                      {ev.estCostUsd !== undefined && (
                        <span className="bg-velvet px-1 py-0.5 text-gold-bright">
                          est ${ev.estCostUsd.toFixed(3)}
                        </span>
                      )}
                    </div>
                  )}

                  <pre className="mt-1.5 overflow-x-auto font-mono text-[10px] leading-snug text-cream/85 whitespace-pre-wrap break-all">
                    {JSON.stringify(ev.properties, null, 2)}
                  </pre>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
