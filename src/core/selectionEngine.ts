import { hexToRgb } from './colorEngine';

export interface SelectionMaskResult {
  mask: Uint8Array; // 0..255 alpha mask per pixel
  pixelCount: number;
  bounds: { x: number; y: number; width: number; height: number } | null;
}

/**
 * Unpack packed Uint32 RGBA (little-endian ABGR on standard JS typed arrays)
 */
function colorDistancePacked(a: number, b: number): number {
  const dr = (a & 0xff) - (b & 0xff);
  const dg = ((a >>> 8) & 0xff) - ((b >>> 8) & 0xff);
  const db = ((a >>> 16) & 0xff) - ((b >>> 16) & 0xff);
  const da = ((a >>> 24) & 0xff) - ((b >>> 24) & 0xff);
  // Weighted max-channel + Euclidean hybrid normalized to 0..100
  return (Math.sqrt(dr * dr + dg * dg + db * db + da * da) / 510) * 100;
}

/**
 * Morphological Gap-Closing barrier map:
 * Marks dark/opaque lineart pixels and dilates them by `gapRadius` pixels
 * so enclosed lineart regions with tiny gaps still fill cleanly without leaking.
 */
function buildGapClosingBarrier(
  u32: Uint32Array,
  width: number,
  height: number,
  gapRadius: number
): Uint8Array | null {
  if (gapRadius <= 0) return null;
  const total = width * height;
  const lineMask = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const px = u32[i];
    const r = px & 0xff;
    const g = (px >>> 8) & 0xff;
    const b = (px >>> 16) & 0xff;
    const a = (px >>> 24) & 0xff;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (a > 120 && lum < 110) {
      lineMask[i] = 1;
    }
  }

  // Horizontal + Vertical separable dilation (non-recursive)
  const rad = Math.min(8, Math.round(gapRadius));
  const temp = new Uint8Array(total);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (lineMask[row + x]) {
        const x0 = Math.max(0, x - rad);
        const x1 = Math.min(width - 1, x + rad);
        for (let k = x0; k <= x1; k++) temp[row + k] = 1;
      }
    }
  }
  const barrier = new Uint8Array(total);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (temp[y * width + x]) {
        const y0 = Math.max(0, y - rad);
        const y1 = Math.min(height - 1, y + rad);
        for (let k = y0; k <= y1; k++) barrier[k * width + x] = 1;
      }
    }
  }
  return barrier;
}

/**
 * Strictly Non-Recursive Scanline / Iterative BFS Magic Wand selection
 * operating directly on a Uint32Array view of the RGBA pixel buffer.
 */
export function computeMagicWandMask(
  rgbaBuffer: Uint8ClampedArray,
  width: number,
  height: number,
  seedX: number,
  seedY: number,
  options: {
    tolerance: number; // 0..100
    contiguous: boolean;
    gapClosing?: number;
    feather?: number;
    existingMask?: Uint8Array | null;
    mode?: 'replace' | 'add' | 'subtract';
  }
): SelectionMaskResult {
  const sx = Math.max(0, Math.min(width - 1, Math.floor(seedX)));
  const sy = Math.max(0, Math.min(height - 1, Math.floor(seedY)));
  const total = width * height;
  const u32 = new Uint32Array(
    rgbaBuffer.buffer,
    rgbaBuffer.byteOffset,
    Math.floor(rgbaBuffer.byteLength / 4)
  );
  const seedColor = u32[sy * width + sx];
  const tol = Math.max(0, Math.min(100, options.tolerance));
  const rawMask = new Uint8Array(total);

  if (!options.contiguous) {
    // Global color match
    for (let i = 0; i < total; i++) {
      if (colorDistancePacked(u32[i], seedColor) <= tol) {
        rawMask[i] = 255;
      }
    }
  } else {
    // Strictly non-recursive scanline flood fill using typed Int32Array stack
    const barrier =
      options.gapClosing && options.gapClosing > 0
        ? buildGapClosingBarrier(u32, width, height, options.gapClosing)
        : null;
    const visited = new Uint8Array(total);
    const stack = new Int32Array(total * 2);
    let sp = 0;

    const matches = (idx: number): boolean => {
      if (visited[idx]) return false;
      if (barrier && barrier[idx] && idx !== sy * width + sx) return false;
      return colorDistancePacked(u32[idx], seedColor) <= tol;
    };

    stack[sp++] = sx;
    stack[sp++] = sy;

    while (sp > 0) {
      const y = stack[--sp];
      const x = stack[--sp];
      const rowOffset = y * width;

      let left = x;
      while (left > 0 && matches(rowOffset + left - 1)) {
        left--;
      }

      let right = x;
      while (right < width - 1 && matches(rowOffset + right + 1)) {
        right++;
      }

      let spanAbove = false;
      let spanBelow = false;

      for (let cx = left; cx <= right; cx++) {
        const idx = rowOffset + cx;
        visited[idx] = 1;
        rawMask[idx] = 255;

        if (y > 0) {
          const aboveOk = matches(idx - width);
          if (!spanAbove && aboveOk) {
            stack[sp++] = cx;
            stack[sp++] = y - 1;
            spanAbove = true;
          } else if (spanAbove && !aboveOk) {
            spanAbove = false;
          }
        }

        if (y < height - 1) {
          const belowOk = matches(idx + width);
          if (!spanBelow && belowOk) {
            stack[sp++] = cx;
            stack[sp++] = y + 1;
            spanBelow = true;
          } else if (spanBelow && !belowOk) {
            spanBelow = false;
          }
        }
      }
    }
  }

  // Optional separable box feathering
  let finalMask: Uint8Array = rawMask;
  if (options.feather && options.feather > 0) {
    finalMask = featherMask(rawMask, width, height, Math.min(12, Math.round(options.feather)));
  }

  // Merge with existing mask based on selection mode
  const mode = options.mode ?? 'replace';
  if (options.existingMask && options.existingMask.length === total && mode !== 'replace') {
    const merged = new Uint8Array(total);
    for (let i = 0; i < total; i++) {
      if (mode === 'add') {
        merged[i] = Math.max(options.existingMask[i], finalMask[i]);
      } else {
        merged[i] = Math.max(0, options.existingMask[i] - finalMask[i]);
      }
    }
    finalMask = merged;
  }

  return summarizeMask(finalMask, width, height);
}

function featherMask(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  const total = width * height;
  const horiz = new Uint8Array(total);
  const out = new Uint8Array(total);
  const diam = radius * 2 + 1;

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        const cx = Math.max(0, Math.min(width - 1, x + k));
        sum += mask[row + cx];
      }
      horiz[row + x] = Math.round(sum / diam);
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        const cy = Math.max(0, Math.min(height - 1, y + k));
        sum += horiz[cy * width + x];
      }
      out[y * width + x] = Math.round(sum / diam);
    }
  }
  return out;
}

export function summarizeMask(
  mask: Uint8Array,
  width: number,
  height: number
): SelectionMaskResult {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let pixelCount = 0;

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (mask[row + x] > 10) {
        pixelCount++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  return {
    mask,
    pixelCount,
    bounds:
      pixelCount > 0
        ? { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 }
        : null,
  };
}

/**
 * Fill pixels covered by `mask` directly into `rgbaBuffer` with alpha-blended hex color.
 */
export function fillMaskWithColor(
  rgbaBuffer: Uint8ClampedArray,
  mask: Uint8Array,
  hexColor: string,
  opacity = 1
): number {
  const rgb = hexToRgb(hexColor);
  const alphaMul = Math.max(0, Math.min(1, opacity));
  let filled = 0;

  for (let i = 0; i < mask.length; i++) {
    const m = mask[i];
    if (m === 0) continue;
    const a = (m / 255) * alphaMul;
    const idx = i * 4;
    const inv = 1 - a;
    const dstA = rgbaBuffer[idx + 3] / 255;
    const outA = a + dstA * inv;

    if (outA > 0) {
      rgbaBuffer[idx] = Math.round((rgb.r * a + rgbaBuffer[idx] * dstA * inv) / outA);
      rgbaBuffer[idx + 1] = Math.round((rgb.g * a + rgbaBuffer[idx + 1] * dstA * inv) / outA);
      rgbaBuffer[idx + 2] = Math.round((rgb.b * a + rgbaBuffer[idx + 2] * dstA * inv) / outA);
      rgbaBuffer[idx + 3] = Math.round(outA * 255);
    }
    filled++;
  }
  return filled;
}

/**
 * Extract boundary edge points from selection mask for marching-ants rendering.
 */
export function extractSelectionBoundarySegments(
  mask: Uint8Array,
  width: number,
  height: number,
  step = 2
): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  for (let y = 1; y < height - 1; y += step) {
    const row = y * width;
    for (let x = 1; x < width - 1; x += step) {
      if (mask[row + x] > 127) {
        if (
          mask[row + x - 1] <= 127 ||
          mask[row + x + 1] <= 127 ||
          mask[row - width + x] <= 127 ||
          mask[row + width + x] <= 127
        ) {
          pts.push({ x, y });
        }
      }
    }
  }
  return pts;
}
