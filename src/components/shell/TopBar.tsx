"use client";

interface TopBarProps {
  streak: number;
  isMuted: boolean;
  onToggleMute: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function TopBar({
  streak,
  isMuted,
  onToggleMute,
  isFullscreen,
  onToggleFullscreen,
}: TopBarProps) {
  return (
    <header className="shrink-0 flex items-center justify-between gap-2 border-b-[3px] border-gold bg-gradient-to-r from-velvet-deep via-velvet to-velvet-deep px-3 py-2.5">
      {/* Left: Pixel FORGER wordmark */}
      <div className="flex items-center gap-2 min-w-0">
        <span
          aria-hidden="true"
          className="inline-block h-2.5 w-2.5 bg-gold shadow-[2px_2px_0_0_#9E7B22] shrink-0"
        />
        <span className="font-pixel text-[13px] sm:text-sm tracking-[0.14em] text-gold-bright drop-shadow-[2px_2px_0_#000]">
          FORGER
        </span>
      </div>

      {/* Right: Streak Badge + Audio Mute Toggle + 1-tap Fullscreen Toggle */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div
          title={`Daily Heist Streak: ${streak}`}
          aria-label={`Streak: ${streak} days`}
          className="pixel-box-sm flex items-center gap-1 bg-velvet px-2 py-1"
          style={
            {
              "--px-border": "#9c7316",
              "--px-hi": "rgba(244,235,217,0.08)",
              "--px-lo": "rgba(0,0,0,0.45)",
            } as React.CSSProperties
          }
        >
          <span aria-hidden="true" className="text-xs leading-none">
            🔥
          </span>
          <span className="font-pixel text-[10px] text-cream leading-none">
            {streak}
          </span>
        </div>

        {/* 16-Bit Audio Mute Toggle */}
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? "Unmute sound effects" : "Mute sound effects"}
          title={isMuted ? "Unmute Audio" : "Mute Audio"}
          className="pixel-box-sm flex items-center justify-center bg-velvet px-2 py-1 text-xs leading-none text-gold-bright hover:bg-gold hover:text-ink active:translate-y-[1px] transition-colors cursor-pointer"
          style={
            {
              "--px-border": "#F4C95D",
              "--px-border-lo": "#9E7B22",
              "--px-hi": "rgba(255,228,158,0.12)",
              "--px-lo": "rgba(10,34,27,0.5)",
            } as React.CSSProperties
          }
        >
          <span aria-hidden="true">{isMuted ? "🔇" : "🔊"}</span>
        </button>

        {/* Fullscreen Toggle */}
        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          className="pixel-box-sm flex items-center justify-center bg-velvet px-2 py-1 text-gold-bright hover:bg-gold hover:text-ink active:translate-y-[1px] transition-colors cursor-pointer"
          style={
            {
              "--px-border": "#F4C95D",
              "--px-border-lo": "#9E7B22",
              "--px-hi": "rgba(255,228,158,0.12)",
              "--px-lo": "rgba(10,34,27,0.5)",
            } as React.CSSProperties
          }
        >
          {isFullscreen ? (
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="currentColor"
              shapeRendering="crispEdges"
              aria-hidden="true"
            >
              <rect x="4" y="1" width="2" height="5" />
              <rect x="1" y="4" width="5" height="2" />
              <rect x="8" y="1" width="2" height="5" />
              <rect x="8" y="4" width="5" height="2" />
              <rect x="4" y="8" width="2" height="5" />
              <rect x="1" y="8" width="5" height="2" />
              <rect x="8" y="8" width="2" height="5" />
              <rect x="8" y="8" width="5" height="2" />
            </svg>
          ) : (
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="currentColor"
              shapeRendering="crispEdges"
              aria-hidden="true"
            >
              <rect x="1" y="1" width="5" height="2" />
              <rect x="1" y="1" width="2" height="5" />
              <rect x="8" y="1" width="5" height="2" />
              <rect x="11" y="1" width="2" height="5" />
              <rect x="1" y="11" width="5" height="2" />
              <rect x="1" y="8" width="2" height="5" />
              <rect x="8" y="11" width="5" height="2" />
              <rect x="11" y="8" width="2" height="5" />
            </svg>
          )}
        </button>
      </div>
    </header>
  );
}
