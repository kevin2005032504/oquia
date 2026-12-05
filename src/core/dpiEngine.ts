import type { ColorMode, DocumentUnit } from '../types/studio';

export interface DocumentPreset {
  id: string;
  category: '印刷' | '社群' | '網頁' | '出版跨頁';
  name: string;
  width: number; // in unit
  height: number; // in unit
  unit: DocumentUnit;
  dpi: number;
  colorMode: ColorMode;
  bleedMm: number;
  facingSpreads?: boolean;
}

export const DOCUMENT_PRESETS: DocumentPreset[] = [
  {
    id: 'print-a4',
    category: '印刷',
    name: 'A4 專業印刷 (300 DPI)',
    width: 210,
    height: 297,
    unit: 'mm',
    dpi: 300,
    colorMode: 'CMYK',
    bleedMm: 3,
  },
  {
    id: 'print-a3',
    category: '印刷',
    name: 'A3 印刷海報 (300 DPI)',
    width: 297,
    height: 420,
    unit: 'mm',
    dpi: 300,
    colorMode: 'CMYK',
    bleedMm: 3,
  },
  {
    id: 'print-b2',
    category: '印刷',
    name: 'B2 展覽海報 (150 DPI)',
    width: 500,
    height: 707,
    unit: 'mm',
    dpi: 150,
    colorMode: 'CMYK',
    bleedMm: 5,
  },
  {
    id: 'social-ig-square',
    category: '社群',
    name: 'Instagram 方形貼文 (1080×1080)',
    width: 1080,
    height: 1080,
    unit: 'px',
    dpi: 72,
    colorMode: 'RGB',
    bleedMm: 0,
  },
  {
    id: 'social-story',
    category: '社群',
    name: '限時動態 / Reels (1080×1920)',
    width: 1080,
    height: 1920,
    unit: 'px',
    dpi: 72,
    colorMode: 'RGB',
    bleedMm: 0,
  },
  {
    id: 'web-hero',
    category: '網頁',
    name: '桌面 16:9 畫布 (1920×1080)',
    width: 1920,
    height: 1080,
    unit: 'px',
    dpi: 72,
    colorMode: 'RGB',
    bleedMm: 0,
  },
  {
    id: 'web-studio',
    category: '網頁',
    name: '標準創作畫布 (1200×900)',
    width: 1200,
    height: 900,
    unit: 'px',
    dpi: 150,
    colorMode: 'RGB',
    bleedMm: 0,
  },
  {
    id: 'pub-spread',
    category: '出版跨頁',
    name: '雜誌 A4 對開跨頁 (300 DPI)',
    width: 210,
    height: 297,
    unit: 'mm',
    dpi: 300,
    colorMode: 'CMYK',
    bleedMm: 3,
    facingSpreads: true,
  },
];

export function unitToPixels(value: number, unit: DocumentUnit, dpi: number): number {
  const safeDpi = Math.max(1, dpi);
  switch (unit) {
    case 'px':
      return Math.round(value);
    case 'in':
      return Math.round(value * safeDpi);
    case 'cm':
      return Math.round((value / 2.54) * safeDpi);
    case 'mm':
      return Math.round((value / 25.4) * safeDpi);
  }
}

export function pixelsToUnit(pixels: number, unit: DocumentUnit, dpi: number): number {
  const safeDpi = Math.max(1, dpi);
  switch (unit) {
    case 'px':
      return Math.round(pixels);
    case 'in':
      return Number((pixels / safeDpi).toFixed(2));
    case 'cm':
      return Number(((pixels / safeDpi) * 2.54).toFixed(2));
    case 'mm':
      return Number(((pixels / safeDpi) * 25.4).toFixed(1));
  }
}

/**
 * Cap live interactive canvas working resolution while tracking true print DPI metadata
 * so 300 DPI A4 edits stay blazingly fast in browser memory and export at true target DPI.
 */
export function computeWorkingDimensions(
  targetPxW: number,
  targetPxH: number,
  maxWorkingEdge = 2048
): { workWidth: number; workHeight: number; scale: number } {
  const maxEdge = Math.max(targetPxW, targetPxH);
  if (maxEdge <= maxWorkingEdge) {
    return { workWidth: Math.max(64, targetPxW), workHeight: Math.max(64, targetPxH), scale: 1 };
  }
  const scale = maxWorkingEdge / maxEdge;
  return {
    workWidth: Math.max(64, Math.round(targetPxW * scale)),
    workHeight: Math.max(64, Math.round(targetPxH * scale)),
    scale,
  };
}

// CRC32 lookup table for binary PNG chunk encoding
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Injects a binary PNG `pHYs` chunk specifying exact pixels-per-meter (DPI / 0.0254)
 * right after the IHDR chunk (or replaces existing pHYs chunk) so Photoshop / Illustrator
 * reads exact physical centimeters & 300 DPI resolution.
 */
export function injectPngDpi(pngBytes: Uint8Array, dpi: number): Uint8Array {
  // Verify PNG signature
  if (
    pngBytes.length < 33 ||
    pngBytes[0] !== 137 ||
    pngBytes[1] !== 80 ||
    pngBytes[2] !== 78 ||
    pngBytes[3] !== 71
  ) {
    return pngBytes;
  }

  const ppm = Math.max(1, Math.round(dpi / 0.0254));
  const physChunk = new Uint8Array(4 + 4 + 9 + 4);
  const view = new DataView(physChunk.buffer);
  view.setUint32(0, 9, false); // data length = 9
  physChunk[4] = 0x70; // 'p'
  physChunk[5] = 0x48; // 'H'
  physChunk[6] = 0x59; // 'Y'
  physChunk[7] = 0x73; // 's'
  view.setUint32(8, ppm, false); // X pixels per unit
  view.setUint32(12, ppm, false); // Y pixels per unit
  physChunk[16] = 1; // unit specifier: meter
  const crc = computeCrc32(physChunk.subarray(4, 17));
  view.setUint32(17, crc, false);

  // Locate IHDR end and strip any pre-existing pHYs chunk
  const chunks: Uint8Array[] = [pngBytes.subarray(0, 8)];
  let offset = 8;
  let inserted = false;

  while (offset + 8 <= pngBytes.length) {
    const dv = new DataView(pngBytes.buffer, pngBytes.byteOffset + offset, 8);
    const len = dv.getUint32(0, false);
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7]
    );
    const totalChunkLen = 12 + len;
    if (offset + totalChunkLen > pngBytes.length) break;

    if (type !== 'pHYs') {
      chunks.push(pngBytes.subarray(offset, offset + totalChunkLen));
    }
    if (type === 'IHDR' && !inserted) {
      chunks.push(physChunk);
      inserted = true;
    }
    offset += totalChunkLen;
  }

  const totalSize = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const ch of chunks) {
    out.set(ch, pos);
    pos += ch.length;
  }
  return out;
}

/**
 * Read DPI back from a PNG's pHYs chunk (useful for verification & unit tests).
 */
export function readPngDpi(pngBytes: Uint8Array): number | null {
  let offset = 8;
  while (offset + 12 <= pngBytes.length) {
    const dv = new DataView(pngBytes.buffer, pngBytes.byteOffset + offset, 8);
    const len = dv.getUint32(0, false);
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7]
    );
    if (type === 'pHYs' && len === 9) {
      const dataDv = new DataView(pngBytes.buffer, pngBytes.byteOffset + offset + 8, 9);
      const ppmX = dataDv.getUint32(0, false);
      const unit = dataDv.getUint8(8);
      if (unit === 1) return Math.round(ppmX * 0.0254);
    }
    offset += 12 + len;
  }
  return null;
}

/**
 * Injects / updates JPEG JFIF APP0 DPI density header (units = 1 DPI, X/Y density = dpi).
 */
export function injectJpegDpi(jpegBytes: Uint8Array, dpi: number): Uint8Array {
  if (jpegBytes.length < 20 || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) {
    return jpegBytes;
  }
  const safeDpi = Math.max(1, Math.min(65535, Math.round(dpi)));
  const out = new Uint8Array(jpegBytes);

  // Check if APP0 JFIF marker already exists right after SOI
  if (
    out[2] === 0xff &&
    out[3] === 0xe0 &&
    out[6] === 0x4a && // 'J'
    out[7] === 0x46 && // 'F'
    out[8] === 0x49 && // 'I'
    out[9] === 0x46 && // 'F'
    out[10] === 0x00
  ) {
    out[13] = 1; // units: dots per inch
    out[14] = (safeDpi >> 8) & 0xff;
    out[15] = safeDpi & 0xff;
    out[16] = (safeDpi >> 8) & 0xff;
    out[17] = safeDpi & 0xff;
    return out;
  }

  // Otherwise insert a standard 18-byte JFIF APP0 segment after SOI (0xFF 0xD8)
  const app0 = new Uint8Array([
    0xff,
    0xe0,
    0x00,
    0x10, // length 16
    0x4a,
    0x46,
    0x49,
    0x46,
    0x00, // "JFIF\0"
    0x01,
    0x01, // version 1.1
    0x01, // units = 1 (DPI)
    (safeDpi >> 8) & 0xff,
    safeDpi & 0xff,
    (safeDpi >> 8) & 0xff,
    safeDpi & 0xff,
    0x00,
    0x00, // no thumbnail
  ]);

  const combined = new Uint8Array(out.length + app0.length);
  combined.set(out.subarray(0, 2), 0);
  combined.set(app0, 2);
  combined.set(out.subarray(2), 2 + app0.length);
  return combined;
}

export function readJpegDpi(jpegBytes: Uint8Array): number | null {
  if (jpegBytes.length < 18 || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) return null;
  if (jpegBytes[2] === 0xff && jpegBytes[3] === 0xe0 && jpegBytes[13] === 1) {
    return (jpegBytes[14] << 8) | jpegBytes[15];
  }
  return null;
}
