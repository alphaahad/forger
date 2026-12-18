import type { CutoutMask } from "@/data/artworks";
import type { PixelStroke } from "@/types/game";

/**
 * Snaps a coordinate to the nearest chunky pixel grid cell.
 */
export function snapToGrid(value: number, blockSize: number): number {
  return Math.floor(value / blockSize) * blockSize;
}

/**
 * Bresenham's line algorithm operating in grid-cell space so fast drags
 * never leave gaps between pixel blocks.
 */
export function bresenhamGridLine(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  blockSize: number
): Array<{ x: number; y: number }> {
  let gx0 = Math.floor(x0 / blockSize);
  let gy0 = Math.floor(y0 / blockSize);
  const gx1 = Math.floor(x1 / blockSize);
  const gy1 = Math.floor(y1 / blockSize);

  const points: Array<{ x: number; y: number }> = [];
  const dx = Math.abs(gx1 - gx0);
  const dy = Math.abs(gy1 - gy0);
  const sx = gx0 < gx1 ? 1 : -1;
  const sy = gy0 < gy1 ? 1 : -1;
  let err = dx - dy;

  while (true) {
    points.push({ x: gx0 * blockSize, y: gy0 * blockSize });
    if (gx0 === gx1 && gy0 === gy1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      gx0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      gy0 += sy;
    }
  }

  return points;
}

/**
 * Renders the full stroke history stack onto a 2D canvas context.
 */
export function renderStrokesToContext(
  ctx: CanvasRenderingContext2D,
  strokes: PixelStroke[],
  width: number,
  height: number
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  for (const stroke of strokes) {
    ctx.fillStyle = stroke.color;
    for (const block of stroke.blocks) {
      ctx.fillRect(block.x, block.y, stroke.size, stroke.size);
    }
  }
}

/**
 * Counts unique painted pixel blocks across all strokes (or total painted blocks)
 * to enforce the minimum-effort guardrail.
 */
export function countPaintedBlocks(strokes: PixelStroke[]): number {
  const uniqueCells = new Set<string>();
  for (const stroke of strokes) {
    for (const b of stroke.blocks) {
      uniqueCells.add(`${b.x},${b.y},${stroke.size}`);
    }
  }
  return uniqueCells.size;
}

/**
 * Loads a same-origin image into an HTMLImageElement.
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Composites the player's pixel-snapped drawing canvas onto the base 16-bit
 * masterpiece via an offscreen canvas and exports a compressed 512px JPEG data URL.
 */
export async function exportCompositeForgery({
  imagePath,
  mask,
  drawingCanvas,
  isBlank,
  targetSize = 512,
  quality = 0.82,
}: {
  imagePath: string;
  mask: CutoutMask;
  drawingCanvas: HTMLCanvasElement;
  isBlank: boolean;
  targetSize?: number;
  quality?: number;
}): Promise<string> {
  const img = await loadImage(imagePath);
  const naturalW = img.naturalWidth || 320;
  const naturalH = img.naturalHeight || 380;

  // Scale so the longest edge is 512px (preserving exact aspect ratio)
  const scale =
    naturalW >= naturalH ? targetSize / naturalW : targetSize / naturalH;
  const outW = Math.round(naturalW * scale);
  const outH = Math.round(naturalH * scale);

  const offscreen = document.createElement("canvas");
  offscreen.width = outW;
  offscreen.height = outH;

  const ctx = offscreen.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize offscreen 2D context");
  }

  // 1. Draw crisp base 16-bit masterpiece
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, outW, outH);

  // 2. Compute exact pixel rectangle of the cutout mask
  const mx = Math.round((mask.x / 100) * outW);
  const my = Math.round((mask.y / 100) * outH);
  const mw = Math.round((mask.width / 100) * outW);
  const mh = Math.round((mask.height / 100) * outH);

  // 3. Fill the cutout region with dark raw canvas / subtle checkerboard
  //    so the hidden original painting never leaks through unpainted areas
  const tile = 8;
  for (let y = 0; y < mh; y += tile) {
    for (let x = 0; x < mw; x += tile) {
      const isEven = (Math.floor(x / tile) + Math.floor(y / tile)) % 2 === 0;
      ctx.fillStyle = isEven ? "#1b1613" : "#241e19";
      ctx.fillRect(
        mx + x,
        my + y,
        Math.min(tile, mw - x),
        Math.min(tile, mh - y)
      );
    }
  }

  // 4. Composite user's pixel drawing cleanly into the cutout region
  if (!isBlank) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(drawingCanvas, mx, my, mw, mh);
  }

  return offscreen.toDataURL("image/jpeg", quality);
}
