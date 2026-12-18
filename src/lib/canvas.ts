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

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0, 0, 0, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

/**
 * Fast iterative 4-way flood fill on a 2D pixel canvas.
 */
export function floodFillContext(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  startX: number,
  startY: number,
  fillHex: string
): void {
  const sx = Math.max(0, Math.min(width - 1, Math.floor(startX)));
  const sy = Math.max(0, Math.min(height - 1, Math.floor(startY)));

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const [fr, fg, fb, fa] = hexToRgba(fillHex);

  const startIdx = (sy * width + sx) * 4;
  const tr = data[startIdx];
  const tg = data[startIdx + 1];
  const tb = data[startIdx + 2];
  const ta = data[startIdx + 3];

  if (tr === fr && tg === fg && tb === fb && ta === fa) {
    return;
  }

  const stack = new Int32Array(width * height);
  let top = 0;
  stack[top++] = sy * width + sx;

  const visited = new Uint8Array(width * height);
  visited[sy * width + sx] = 1;

  while (top > 0) {
    const pos = stack[--top];
    const x = pos % width;
    const y = (pos - x) / width;
    const idx = pos * 4;

    data[idx] = fr;
    data[idx + 1] = fg;
    data[idx + 2] = fb;
    data[idx + 3] = fa;

    const neighbors = [
      x > 0 ? pos - 1 : -1,
      x + 1 < width ? pos + 1 : -1,
      y > 0 ? pos - width : -1,
      y + 1 < height ? pos + width : -1,
    ];

    for (let i = 0; i < 4; i++) {
      const nPos = neighbors[i];
      if (nPos < 0 || visited[nPos]) continue;
      const nIdx = nPos * 4;
      if (
        data[nIdx] === tr &&
        data[nIdx + 1] === tg &&
        data[nIdx + 2] === tb &&
        data[nIdx + 3] === ta
      ) {
        visited[nPos] = 1;
        stack[top++] = nPos;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Renders the full action history stack (brush strokes + flood fills) onto a 2D canvas context.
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
    if (stroke.kind === "fill") {
      floodFillContext(ctx, width, height, stroke.x, stroke.y, stroke.color);
    } else {
      ctx.fillStyle = stroke.color;
      for (const block of stroke.blocks) {
        ctx.fillRect(block.x, block.y, stroke.size, stroke.size);
      }
    }
  }
}

/**
 * Counts unique painted pixel blocks across all strokes (plus flood-fill weight).
 */
export function countPaintedBlocks(strokes: PixelStroke[]): number {
  const uniqueCells = new Set<string>();
  let fillWeight = 0;
  for (const stroke of strokes) {
    if (stroke.kind === "fill") {
      fillWeight += 24;
    } else {
      for (const b of stroke.blocks) {
        uniqueCells.add(`${b.x},${b.y},${stroke.size}`);
      }
    }
  }
  return uniqueCells.size + fillWeight;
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
