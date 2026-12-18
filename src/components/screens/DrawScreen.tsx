"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { Artwork } from "@/data/artworks";
import {
  BRUSH_PIXEL_SIZES,
  type BrushSizeKey,
  type GameMode,
  type PixelStroke,
} from "@/types/game";
import {
  bresenhamGridLine,
  countPaintedBlocks,
  exportCompositeForgery,
  renderStrokesToContext,
  snapToGrid,
} from "@/lib/canvas";
import { PixelFrame } from "@/components/ui/PixelFrame";
import { PixelButton } from "@/components/ui/PixelButton";

const DRAW_DURATION_MS = 30_000;
const MIN_STROKES = 3;
const MIN_BLOCKS = 15;

export interface DrawSubmitResult {
  strokeCount: number;
  colorCount: number;
  paintedBlocks: number;
  isBlank: boolean;
  drawElapsedMs: number;
  compositeDataUrl: string;
}

interface DrawScreenProps {
  artwork: Artwork;
  mode: GameMode;
  roundIndex: number;
  totalRounds: number;
  onSubmit: (result: DrawSubmitResult) => void;
}

function formatClock(ms: number): string {
  const secs = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function DrawScreen({
  artwork,
  mode,
  roundIndex,
  totalRounds,
  onSubmit,
}: DrawScreenProps) {
  const [selectedColor, setSelectedColor] = useState<string>(artwork.palette[0]);
  const [brushKey, setBrushKey] = useState<BrushSizeKey>("M");
  const [strokes, setStrokes] = useState<PixelStroke[]>([]);
  const [remainingMs, setRemainingMs] = useState<number>(DRAW_DURATION_MS);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Logical canvas resolution matched cleanly to 512px export scale
  const [canvasDims, setCanvasDims] = useState<{ w: number; h: number }>({
    w: Math.max(96, Math.round(512 * (artwork.mask.width / 100))),
    h: Math.max(96, Math.round(512 * 1.2 * (artwork.mask.height / 100))),
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<PixelStroke[]>([]);
  const activeStrokeRef = useRef<PixelStroke | null>(null);
  const activeBlockSetRef = useRef<Set<string>>(new Set());
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const startedAtRef = useRef<number>(0);
  const submittedRef = useRef<boolean>(false);

  const brushSize = BRUSH_PIXEL_SIZES[brushKey];

  // Keep strokesRef synchronized for timer auto-submit
  useEffect(() => {
    strokesRef.current = strokes;
  }, [strokes]);

  // Reset state whenever artwork changes
  useEffect(() => {
    setSelectedColor(artwork.palette[0]);
    setBrushKey("M");
    setStrokes([]);
    strokesRef.current = [];
    activeStrokeRef.current = null;
    isDrawingRef.current = false;
    submittedRef.current = false;
    setIsSubmitting(false);
    setRemainingMs(DRAW_DURATION_MS);
    startedAtRef.current = performance.now();
  }, [artwork]);

  // Re-render canvas whenever strokes or canvas dimensions change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    renderStrokesToContext(ctx, strokes, canvasDims.w, canvasDims.h);
  }, [strokes, canvasDims]);

  const paintedBlocks = useMemo(() => countPaintedBlocks(strokes), [strokes]);
  const strokeCount = strokes.length;
  const canManualSubmit =
    !isSubmitting && (strokeCount >= MIN_STROKES || paintedBlocks >= MIN_BLOCKS);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const nw = img.naturalWidth || 320;
    const nh = img.naturalHeight || 380;
    const scale = nw >= nh ? 512 / nw : 512 / nh;
    const fullW = nw * scale;
    const fullH = nh * scale;
    const cw = Math.max(64, Math.round(fullW * (artwork.mask.width / 100)));
    const ch = Math.max(64, Math.round(fullH * (artwork.mask.height / 100)));
    setCanvasDims({ w: cw, h: ch });
  };

  const finalizeSubmission = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setIsSubmitting(true);

    // Commit any in-progress stroke if the timer expired mid-drag
    const finalStrokes = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
      : strokesRef.current;
    activeStrokeRef.current = null;
    isDrawingRef.current = false;

    const finalStrokeCount = finalStrokes.length;
    const finalColorCount = new Set(finalStrokes.map((s) => s.color)).size;
    const finalPaintedBlocks = countPaintedBlocks(finalStrokes);
    const isBlank = finalStrokeCount === 0 || finalPaintedBlocks === 0;
    const drawElapsedMs = startedAtRef.current
      ? Math.min(DRAW_DURATION_MS, Math.round(performance.now() - startedAtRef.current))
      : DRAW_DURATION_MS;

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        renderStrokesToContext(ctx, finalStrokes, canvas.width, canvas.height);
      }
    }

    try {
      const compositeDataUrl = canvas
        ? await exportCompositeForgery({
            imagePath: artwork.imagePath,
            mask: artwork.mask,
            drawingCanvas: canvas,
            isBlank,
            targetSize: 512,
            quality: 0.82,
          })
        : "";

      onSubmit({
        strokeCount: finalStrokeCount,
        colorCount: finalColorCount,
        paintedBlocks: finalPaintedBlocks,
        isBlank,
        drawElapsedMs,
        compositeDataUrl,
      });
    } catch {
      onSubmit({
        strokeCount: finalStrokeCount,
        colorCount: finalColorCount,
        paintedBlocks: finalPaintedBlocks,
        isBlank,
        drawElapsedMs,
        compositeDataUrl: "",
      });
    }
  }, [artwork.imagePath, artwork.mask, onSubmit]);

  // 30-second countdown timer
  useEffect(() => {
    startedAtRef.current = performance.now();
    const interval = window.setInterval(() => {
      if (submittedRef.current) return;
      const elapsed = performance.now() - startedAtRef.current;
      const left = Math.max(0, DRAW_DURATION_MS - elapsed);
      setRemainingMs(left);
      if (left <= 0) {
        void finalizeSubmission();
      }
    }, 60);

    return () => window.clearInterval(interval);
  }, [artwork.id, finalizeSubmission]);

  const getCanvasPoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const rawX = (e.clientX - rect.left) * scaleX;
    const rawY = (e.clientY - rect.top) * scaleY;
    return {
      x: Math.max(0, Math.min(canvas.width - 1, rawX)),
      y: Math.max(0, Math.min(canvas.height - 1, rawY)),
    };
  };

  const paintBlocks = (
    points: Array<{ x: number; y: number }>,
    color: string,
    size: number
  ) => {
    const canvas = canvasRef.current;
    const stroke = activeStrokeRef.current;
    if (!canvas || !stroke) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = color;

    for (const pt of points) {
      const key = `${pt.x},${pt.y}`;
      if (!activeBlockSetRef.current.has(key)) {
        activeBlockSetRef.current.add(key);
        stroke.blocks.push(pt);
        ctx.fillRect(pt.x, pt.y, size, size);
      }
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (submittedRef.current || isSubmitting) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const pt = getCanvasPoint(e);
    if (!pt) return;

    const snappedX = snapToGrid(pt.x, brushSize);
    const snappedY = snapToGrid(pt.y, brushSize);

    isDrawingRef.current = true;
    lastPointRef.current = { x: snappedX, y: snappedY };
    activeBlockSetRef.current = new Set<string>();
    activeStrokeRef.current = {
      color: selectedColor,
      size: brushSize,
      blocks: [],
    };

    paintBlocks([{ x: snappedX, y: snappedY }], selectedColor, brushSize);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || submittedRef.current || isSubmitting) return;
    e.preventDefault();

    const pt = getCanvasPoint(e);
    if (!pt || !lastPointRef.current) return;

    const snappedX = snapToGrid(pt.x, brushSize);
    const snappedY = snapToGrid(pt.y, brushSize);

    const linePoints = bresenhamGridLine(
      lastPointRef.current.x,
      lastPointRef.current.y,
      snappedX,
      snappedY,
      brushSize
    );

    paintBlocks(linePoints, selectedColor, brushSize);
    lastPointRef.current = { x: snappedX, y: snappedY };
  };

  const finishStroke = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;

    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;

    if (finished && finished.blocks.length > 0) {
      setStrokes((prev) => [...prev, finished]);
    }
  };

  const handleUndo = () => {
    if (isSubmitting || strokes.length === 0) return;
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (isSubmitting || strokes.length === 0) return;
    setStrokes([]);
  };

  const secondsLeft = Math.max(0, Math.ceil(remainingMs / 1000));
  const isUrgent = secondsLeft <= 7;
  const progressPct = Math.max(
    0,
    Math.min(100, (remainingMs / DRAW_DURATION_MS) * 100)
  );

  const roundLabel =
    mode === "daily"
      ? `ROUND ${roundIndex + 1}/${totalRounds} • ${artwork.difficulty.toUpperCase()}`
      : `ARCHIVE • ${artwork.difficulty.toUpperCase()}`;

  return (
    <div className="flex h-full flex-col justify-between gap-2 px-3.5 py-2.5 overflow-hidden select-none">
      {/* Top: Round Info + 30s Draining Pixel Timer */}
      <div className="shrink-0 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-pixel text-[8px] sm:text-[9px] text-gold uppercase tracking-wider">
            {roundLabel}
          </span>
          <span
            className={`font-pixel text-[11px] sm:text-xs tabular-nums ${
              isUrgent ? "text-crimson animate-pulse" : "text-cream"
            }`}
          >
            {formatClock(remainingMs)}
          </span>
        </div>

        {/* Draining Pixel Progress Bar (turns crimson under 7s) */}
        <div
          className={`h-2.5 w-full bg-velvet-deep border-2 overflow-hidden ${
            isUrgent ? "border-crimson" : "border-gold-dim"
          }`}
        >
          <div
            className={`h-full transition-[width] duration-75 ease-linear ${
              isUrgent ? "bg-crimson" : "bg-gold"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Center: Painting with Locked Pixel-Snapped Cutout Canvas */}
      <div className="flex-1 min-h-0 flex items-center justify-center py-0.5">
        <PixelFrame
          variant="velvet"
          compact
          className="p-1.5 bg-velvet-deep max-h-full flex items-center justify-center"
        >
          <div className="relative inline-block border-2 border-gold-dim bg-gallery overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={artwork.imagePath}
              alt={artwork.title}
              draggable={false}
              onLoad={handleImageLoad}
              className="pixelated block max-h-[calc(100dvh-310px)] sm:max-h-[410px] w-auto max-w-full object-contain pointer-events-none select-none"
            />

            {/* Clipped Cutout Mask Drawing Zone */}
            <div
              style={{
                left: `${artwork.mask.x}%`,
                top: `${artwork.mask.y}%`,
                width: `${artwork.mask.width}%`,
                height: `${artwork.mask.height}%`,
              }}
              className="absolute border-2 border-dashed border-gold cutout-checkerboard overflow-hidden shadow-[0_0_0_2px_rgba(20,17,15,0.85)]"
            >
              <canvas
                ref={canvasRef}
                width={canvasDims.w}
                height={canvasDims.h}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                style={{ touchAction: "none" }}
                className="pixelated block h-full w-full cursor-crosshair"
                aria-label={`Forge cutout canvas for ${artwork.title}`}
              />
            </div>
          </div>
        </PixelFrame>
      </div>

      {/* Bottom Controls Bar: Swatches + Brush Sizes + Undo/Clear + Submit */}
      <div className="shrink-0 flex flex-col gap-2 pb-0.5">
        {/* Row 1: 4 Pigment Swatches + 3 Brush Sizes */}
        <div className="flex items-center justify-between gap-2 bg-velvet-deep border-2 border-gold-dim px-2.5 py-2">
          {/* 4 Painting-Specific Pigment Swatches */}
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Pigment swatches">
            {artwork.palette.map((hex, i) => {
              const active = selectedColor === hex;
              return (
                <button
                  key={hex}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={`Pigment ${i + 1}: ${hex}`}
                  onClick={() => setSelectedColor(hex)}
                  style={{ backgroundColor: hex }}
                  className={`h-7 w-7 cursor-pointer transition-transform ${
                    active
                      ? "scale-110 ring-2 ring-cream shadow-[0_0_0_3px_#14110f,0_0_0_5px_#d4af37]"
                      : "border-2 border-cream/35 hover:scale-105"
                  }`}
                />
              );
            })}
          </div>

          {/* Divider */}
          <div aria-hidden="true" className="h-6 w-[2px] bg-gold-dim/50" />

          {/* 3 Brush Sizes (S / M / L) */}
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Brush size">
            {(["S", "M", "L"] as BrushSizeKey[]).map((key) => {
              const active = brushKey === key;
              const dotPx = key === "S" ? 6 : key === "M" ? 10 : 14;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={`Brush size ${key} (${BRUSH_PIXEL_SIZES[key]}px)`}
                  onClick={() => setBrushKey(key)}
                  className={`flex h-7 w-7 items-center justify-center cursor-pointer border-2 ${
                    active
                      ? "border-gold bg-gold/25"
                      : "border-gold-dim/60 bg-velvet hover:border-gold"
                  }`}
                >
                  <span
                    className="inline-block bg-cream"
                    style={{ width: `${dotPx}px`, height: `${dotPx}px` }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 2: UNDO / CLEAR + Guardrail Status */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PixelButton
              variant="velvet"
              size="sm"
              disabled={strokes.length === 0 || isSubmitting}
              onClick={handleUndo}
            >
              UNDO
            </PixelButton>
            <PixelButton
              variant="velvet"
              size="sm"
              disabled={strokes.length === 0 || isSubmitting}
              onClick={handleClear}
            >
              CLEAR
            </PixelButton>
          </div>

          <span className="font-mono text-[10px] text-cream/70 text-right">
            {canManualSubmit
              ? `${strokeCount} strokes • Ready`
              : `Paint ${Math.max(0, MIN_STROKES - strokeCount)} more stroke${
                  MIN_STROKES - strokeCount === 1 ? "" : "s"
                } to submit`}
          </span>
        </div>

        {/* Row 3: Primary Submit CTA */}
        <PixelButton
          variant="gold"
          size="md"
          fullWidth
          disabled={!canManualSubmit}
          onClick={() => void finalizeSubmission()}
        >
          {isSubmitting ? "SEALING CANVAS..." : "[ SUBMIT FORGERY ]"}
        </PixelButton>
      </div>
    </div>
  );
}
