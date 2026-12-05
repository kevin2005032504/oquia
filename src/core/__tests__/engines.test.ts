import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampColorToGamutMask,
  extractPaletteKMeans,
  generateColorwayVariants,
  hexToRgb,
  isOutOfCmykGamut,
  mixPigmentKubelkaMunk,
  oklchToRgb,
  rgbToCmyk,
  rgbToHex,
  rgbToHsb,
  rgbToOklch,
  synthesizeMasterStyleDNA,
  analyzeStyleReferences,
} from '../colorEngine';
import {
  injectJpegDpi,
  injectPngDpi,
  pixelsToUnit,
  readJpegDpi,
  readPngDpi,
  unitToPixels,
} from '../dpiEngine';
import { computeMagicWandMask, fillMaskWithColor } from '../selectionEngine';
import {
  eraseLineartToIntersection,
  WARP_PRESETS,
  warpPointNormalized,
} from '../vectorEngine';
import { runPublishingPreflight } from '../publishingEngine';
import {
  getViewportGesturePermissions,
  shouldAllowPointerDraw,
  toggleQuickViewportLock,
} from '../viewportLock';
import type { StyleReferenceImage, StudioDocument } from '../../types/studio';

test('Color Engine: RGB <-> OKLCH <-> CMYK <-> HSB round-trip accuracy', () => {
  const src = { r: 59, g: 130, b: 246 };
  const oklch = rgbToOklch(src);
  const back = oklchToRgb(oklch);
  assert.ok(Math.abs(back.r - src.r) <= 2);
  assert.ok(Math.abs(back.g - src.g) <= 2);
  assert.ok(Math.abs(back.b - src.b) <= 2);

  const cmyk = rgbToCmyk(src);
  assert.equal(cmyk.k, 4);
  const hsb = rgbToHsb(src);
  assert.ok(hsb.h >= 210 && hsb.h <= 225);
});

test('Color Engine: Kubelka-Munk Yellow + Blue mixes to painterly Green', () => {
  const mixed = mixPigmentKubelkaMunk('#FFE600', '#0055FF', 0.5);
  const rgb = hexToRgb(mixed);
  assert.ok(rgb.g > rgb.r && rgb.g > rgb.b, `Expected green dominance, got ${mixed}`);
  assert.equal(isOutOfCmykGamut('#00FF88'), true);
});

test('Color Engine: Gamut Mask clamps out-of-polygon saturated colors inside safe polygon', () => {
  const warmPoly = [
    { angle: 10, radius: 0.45 },
    { angle: 60, radius: 0.5 },
    { angle: 120, radius: 0.3 },
  ];
  const clamped = clampColorToGamutMask('#0044FF', warmPoly);
  const hsb = rgbToHsb(hexToRgb(clamped));
  assert.ok(hsb.s <= 55, `Clamped saturation should stay within mask polygon, got ${hsb.s}`);
});

test('Color Engine: K-Means extraction, 60-30-10 Colorways, and MasterStyleDNA synthesis', () => {
  const buf = new Uint8ClampedArray(64 * 4);
  for (let i = 0; i < 64; i++) {
    const idx = i * 4;
    if (i < 32) {
      buf[idx] = 20; buf[idx + 1] = 40; buf[idx + 2] = 90; buf[idx + 3] = 255;
    } else {
      buf[idx] = 240; buf[idx + 1] = 180; buf[idx + 2] = 30; buf[idx + 3] = 255;
    }
  }
  const km = extractPaletteKMeans(buf, 2);
  assert.equal(km.palette.length, 2);

  const refs: StyleReferenceImage[] = [
    {
      id: 'r1', name: '暖色圖', thumbnailDataUrl: '', weight: 80, enabled: true,
      extractedPalette: ['#F59E0B', '#B45309', '#FEF3C7'], avgLuminance: 0.72,
      contrastScore: 0.6, avgSaturation: 75, dominantHue: 38,
      dimensions: { hueGamut: 90, valueContrast: 80, compositionWhitespace: 70, brushTexture: 70, lightingMood: 80, semanticBackground: 70, semanticPerson: 70, semanticEvent: 60, semanticObject: 80 },
    },
    {
      id: 'r2', name: '冷色夜景', thumbnailDataUrl: '', weight: 80, enabled: true,
      extractedPalette: ['#0F172A', '#1D4ED8', '#38BDF8'], avgLuminance: 0.25,
      contrastScore: 0.78, avgSaturation: 65, dominantHue: 220,
      dimensions: { hueGamut: 90, valueContrast: 85, compositionWhitespace: 50, brushTexture: 60, lightingMood: 90, semanticBackground: 80, semanticPerson: 60, semanticEvent: 70, semanticObject: 60 },
    },
  ];
  const analysis = analyzeStyleReferences(refs);
  assert.ok(analysis.conflicts.length >= 2);
  assert.equal(analysis.questions.length, 4);

  const dna = synthesizeMasterStyleDNA('測試DNA', refs, analysis.questions);
  assert.equal(dna.primaryColors.length, 3);
  assert.ok(dna.fullPalette.length >= 6);
  const colorways = generateColorwayVariants(dna.fullPalette);
  assert.equal(colorways.length, 8);
});

test('DPI Engine: A4 300 DPI unit conversion and binary PNG pHYs + JPEG APP0 DPI injection', () => {
  assert.equal(unitToPixels(210, 'mm', 300), 2480);
  assert.equal(unitToPixels(297, 'mm', 300), 3508);
  assert.equal(pixelsToUnit(2480, 'mm', 300), 210);

  // Minimal valid PNG byte sequence (Signature + IHDR + IEND)
  const minimalPng = new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10,
    0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137,
    0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
  ]);
  const withDpi = injectPngDpi(minimalPng, 300);
  assert.equal(readPngDpi(withDpi), 300);

  const minimalJpg = new Uint8Array([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00,
    0x01, 0x01, 0x00, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xff, 0xd9,
  ]);
  const jpg300 = injectJpegDpi(minimalJpg, 300);
  assert.equal(readJpegDpi(jpg300), 300);
});

test('Selection Engine: Non-recursive Scanline Magic Wand & Flood Fill on Uint32Array', () => {
  const w = 20;
  const h = 20;
  const rgba = new Uint8ClampedArray(w * h * 4);
  // White canvas with black vertical wall at x=10
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const isWall = x === 10;
      rgba[idx] = isWall ? 0 : 255;
      rgba[idx + 1] = isWall ? 0 : 255;
      rgba[idx + 2] = isWall ? 0 : 255;
      rgba[idx + 3] = 255;
    }
  }
  const res = computeMagicWandMask(rgba, w, h, 2, 2, { tolerance: 10, contiguous: true });
  // Left side is 10 cols x 20 rows = 200 pixels
  assert.equal(res.pixelCount, 200);
  assert.deepEqual(res.bounds, { x: 0, y: 0, width: 10, height: 20 });

  const filled = fillMaskWithColor(rgba, res.mask, '#3B82F6', 1);
  assert.equal(filled, 200);
  assert.equal(rgbToHex({ r: rgba[0], g: rgba[1], b: rgba[2] }), '#3B82F6');
  // Right side untouched
  const rightIdx = (2 * w + 15) * 4;
  assert.equal(rgba[rightIdx], 255);
});

test('Vector Engine: All 15 Adobe AI Warp presets & Erase-to-Intersection lineart splitter', () => {
  assert.equal(WARP_PRESETS.length, 15);
  for (const preset of WARP_PRESETS) {
    const pt = warpPointNormalized(0.5, 0.5, preset.id, 50, true);
    assert.ok(Number.isFinite(pt.u) && Number.isFinite(pt.v));
  }

  // Two crossing strokes: horizontal (0,50)->(100,50) and vertical (50,0)->(50,100)
  const strokes = [
    {
      id: 'h',
      color: '#000',
      opacity: 1,
      points: [
        { x: 0, y: 50, width: 3, pressure: 1 },
        { x: 30, y: 50, width: 3, pressure: 1 },
        { x: 70, y: 50, width: 3, pressure: 1 },
        { x: 100, y: 50, width: 3, pressure: 1 },
      ],
    },
    {
      id: 'v',
      color: '#000',
      opacity: 1,
      points: [
        { x: 50, y: 0, width: 3, pressure: 1 },
        { x: 50, y: 100, width: 3, pressure: 1 },
      ],
    },
  ];
  const afterErase = eraseLineartToIntersection(strokes, 95, 50, 20);
  // Only the dangling right segment beyond intersection should be trimmed, leaving the left segment + vertical line
  assert.equal(afterErase.length, 2);
});

test('Publishing Preflight & 3-Stage Viewport Lock rules', () => {
  const mockDoc: StudioDocument = {
    id: 'd1', name: 'Print Test', width: 1000, height: 1400, dpi: 150, unit: 'mm',
    colorMode: 'CMYK', bleedMm: 0, safeMarginMm: 5, backgroundColor: '#FFFFFF',
    layers: [], activeLayerId: '', pages: [{ id: 'p1', name: 'P1', masterApplied: true, notes: '' }],
    activePageIndex: 0, facingSpreads: false, masterHeader: '', masterFooter: '', autoPageNumbers: true,
    framesCount: 1, activeFrameIndex: 0, fps: 12, onionSkinEnabled: false, historyNodes: [], currentHistoryId: '',
  };
  const issues = runPublishingPreflight(mockDoc);
  assert.ok(issues.some((i) => i.id === 'pf-dpi-low'));
  assert.ok(issues.some((i) => i.id === 'pf-bleed-missing'));

  assert.deepEqual(getViewportGesturePermissions('lock-all'), {
    allowZoom: false, allowPan: false, allowRotate: false, allowDrawing: true,
  });
  assert.deepEqual(getViewportGesturePermissions('lock-rotation'), {
    allowZoom: true, allowPan: true, allowRotate: false, allowDrawing: true,
  });
  assert.equal(toggleQuickViewportLock('unlocked'), 'lock-all');
  assert.equal(toggleQuickViewportLock('lock-all'), 'unlocked');
  assert.equal(shouldAllowPointerDraw('touch', true), false);
  assert.equal(shouldAllowPointerDraw('pen', true), true);
});
