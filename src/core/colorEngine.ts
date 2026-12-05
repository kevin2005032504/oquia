import type {
  ColorProofMode,
  ColorwayVariant,
  GamutMaskPoint,
  MasterStyleDNA,
  StyleConflictQuestion,
  StyleReferenceImage,
} from '../types/studio';

export interface RGB {
  r: number; // 0..255
  g: number; // 0..255
  b: number; // 0..255
}

export interface HSB {
  h: number; // 0..360
  s: number; // 0..100
  b: number; // 0..100
}

export interface CMYK {
  c: number; // 0..100
  m: number; // 0..100
  y: number; // 0..100
  k: number; // 0..100
}

export interface OKLCH {
  l: number; // 0..1
  c: number; // 0..0.4
  h: number; // 0..360
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 59, g: 130, b: 246 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function rgbToHsb({ r, g, b }: RGB): HSB {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  return { h: Math.round(h), s: Math.round(s), b: Math.round(max * 100) };
}

export function hsbToRgb({ h, s, b }: HSB): RGB {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const bn = clamp(b, 0, 100) / 100;
  const c = bn * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = bn - c;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

export function rgbToCmyk({ r, g, b }: RGB): CMYK {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 0.9999) return { c: 0, m: 0, y: 0, k: 100 };
  const c = ((1 - rn - k) / (1 - k)) * 100;
  const m = ((1 - gn - k) / (1 - k)) * 100;
  const y = ((1 - bn - k) / (1 - k)) * 100;
  return {
    c: Math.round(c),
    m: Math.round(m),
    y: Math.round(y),
    k: Math.round(k * 100),
  };
}

export function cmykToRgb({ c, m, y, k }: CMYK): RGB {
  const cn = clamp(c, 0, 100) / 100;
  const mn = clamp(m, 0, 100) / 100;
  const yn = clamp(y, 0, 100) / 100;
  const kn = clamp(k, 0, 100) / 100;
  return {
    r: Math.round(255 * (1 - cn) * (1 - kn)),
    g: Math.round(255 * (1 - mn) * (1 - kn)),
    b: Math.round(255 * (1 - yn) * (1 - kn)),
  };
}

function srgbToLinear(c: number): number {
  const v = clamp(c, 0, 255) / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearToSrgb(v: number): number {
  const cl = clamp(v, 0, 1);
  const s = cl <= 0.0031308 ? 12.92 * cl : 1.055 * Math.pow(cl, 1 / 2.4) - 0.055;
  return Math.round(clamp(s, 0, 1) * 255);
}

/** Exact Björn Ottosson OKLab / OKLCH conversion */
export function rgbToOklch(rgb: RGB): OKLCH {
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bLab = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.hypot(a, bLab);
  let H = (Math.atan2(bLab, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  return {
    l: Number(clamp(L, 0, 1).toFixed(4)),
    c: Number(clamp(C, 0, 0.4).toFixed(4)),
    h: Number(H.toFixed(1)),
  };
}

export function oklchToRgb(oklch: OKLCH): RGB {
  const L = clamp(oklch.l, 0, 1);
  const C = clamp(oklch.c, 0, 0.4);
  const hRad = (oklch.h * Math.PI) / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return {
    r: linearToSrgb(rLin),
    g: linearToSrgb(gLin),
    b: linearToSrgb(bLin),
  };
}

/** Detect CMYK print out-of-gamut colors (high chroma electric RGB blues/greens/neons) */
export function isOutOfCmykGamut(hex: string): boolean {
  const rgb = hexToRgb(hex);
  const oklch = rgbToOklch(rgb);
  const cmyk = rgbToCmyk(rgb);
  const totalInk = cmyk.c + cmyk.m + cmyk.y + cmyk.k;
  if (oklch.c > 0.21) return true;
  if (rgb.g > 220 && rgb.r < 90 && rgb.b < 140) return true;
  if (rgb.b > 225 && rgb.r < 95 && rgb.g < 140) return true;
  if (totalInk > 320) return true;
  return false;
}

/** Perceptual relative luminance 0..1 */
export function getRelativeLuminance(rgb: RGB): number {
  return 0.2126 * srgbToLinear(rgb.r) + 0.7152 * srgbToLinear(rgb.g) + 0.0722 * srgbToLinear(rgb.b);
}

/**
 * Kubelka-Munk physical subtractive pigment mixing.
 * Converts sRGB reflectances R into absorption/scattering ratios K/S = (1 - R)^2 / (2R),
 * mixes linearly in K/S space, then recovers reflectance R = 1 + K/S - sqrt((K/S)^2 + 2(K/S)).
 * Example: Yellow (#FFE100) + Blue (#0055FF) naturally produces a rich Painterly Green instead of muddy gray!
 */
export function mixPigmentKubelkaMunk(hexA: string, hexB: string, ratioB: number): string {
  const t = clamp(ratioB, 0, 1);
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);

  const mixChannel = (ca: number, cb: number) => {
    const ra = clamp(srgbToLinear(ca), 0.008, 0.992);
    const rb = clamp(srgbToLinear(cb), 0.008, 0.992);
    const ksa = ((1 - ra) * (1 - ra)) / (2 * ra);
    const ksb = ((1 - rb) * (1 - rb)) / (2 * rb);
    const ks = ksa * (1 - t) + ksb * t;
    const rOut = 1 + ks - Math.sqrt(ks * ks + 2 * ks);
    return linearToSrgb(rOut);
  };

  return rgbToHex({
    r: mixChannel(a.r, b.r),
    g: mixChannel(a.g, b.g),
    b: mixChannel(a.b, b.b),
  });
}

export function mixRgbOptical(hexA: string, hexB: string, ratioB: number): string {
  const t = clamp(ratioB, 0, 1);
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex({
    r: a.r * (1 - t) + b.r * t,
    g: a.g * (1 - t) + b.g * t,
    b: a.b * (1 - t) + b.b * t,
  });
}

/** Gamut Masking polygon geometry (polar angle/radius -> unit circle Cartesian) */
function polarToXY(pt: GamutMaskPoint): { x: number; y: number } {
  const rad = (pt.angle * Math.PI) / 180;
  return { x: Math.cos(rad) * pt.radius, y: Math.sin(rad) * pt.radius };
}

export function isPointInGamutPolygon(
  x: number,
  y: number,
  polygon: GamutMaskPoint[]
): boolean {
  if (polygon.length < 3) return true;
  const pts = polygon.map(polarToXY);
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x;
    const yi = pts[i].y;
    const xj = pts[j].x;
    const yj = pts[j].y;
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Clamp any hex color strictly inside the Gamut Mask polygon in hue-saturation space */
export function clampColorToGamutMask(hex: string, polygon: GamutMaskPoint[]): string {
  if (polygon.length < 3) return hex;
  const hsb = rgbToHsb(hexToRgb(hex));
  const rad = (hsb.h * Math.PI) / 180;
  const r = hsb.s / 100;
  const px = Math.cos(rad) * r;
  const py = Math.sin(rad) * r;

  if (isPointInGamutPolygon(px, py, polygon)) return hex;

  // Project onto nearest edge of polygon
  const pts = polygon.map(polarToXY);
  let bestX = pts[0].x;
  let bestY = pts[0].y;
  let bestDistSq = Infinity;

  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const abLenSq = abx * abx + aby * aby || 1e-6;
    const t = clamp(((px - a.x) * abx + (py - a.y) * aby) / abLenSq, 0, 1);
    const cx = a.x + t * abx;
    const cy = a.y + t * aby;
    const dSq = (px - cx) * (px - cx) + (py - cy) * (py - cy);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = cx;
      bestY = cy;
    }
  }

  let newH = (Math.atan2(bestY, bestX) * 180) / Math.PI;
  if (newH < 0) newH += 360;
  const newS = clamp(Math.hypot(bestX, bestY) * 100, 0, 100);
  return rgbToHex(hsbToRgb({ h: newH, s: newS, b: hsb.b }));
}

/** CSS filter string for Proofing / Value Check / Colorblindness simulation */
export function getColorProofCssFilter(mode: ColorProofMode): string {
  switch (mode) {
    case 'grayscale':
      return 'grayscale(100%)';
    case 'protanopia':
      return 'url(#coloroox-protanopia)';
    case 'deuteranopia':
      return 'url(#coloroox-deuteranopia)';
    case 'tritanopia':
      return 'url(#coloroox-tritanopia)';
    case 'cmyk-gamut':
      return 'saturate(0.84) contrast(0.96)';
    default:
      return 'none';
  }
}

/**
 * Deterministic K-Means++ palette & luminance statistics extraction
 * directly from RGBA Uint8ClampedArray pixel data.
 */
export function extractPaletteKMeans(
  pixels: Uint8ClampedArray,
  k = 6,
  maxSamples = 1600
): {
  palette: string[];
  avgLuminance: number;
  contrastScore: number;
  avgSaturation: number;
  dominantHue: number;
} {
  const totalPixels = Math.floor(pixels.length / 4);
  if (totalPixels === 0) {
    return {
      palette: ['#18181B', '#3B82F6', '#F59E0B', '#E4E4E7', '#52525B', '#EC4899'],
      avgLuminance: 0.5,
      contrastScore: 0.5,
      avgSaturation: 50,
      dominantHue: 215,
    };
  }

  const stride = Math.max(1, Math.floor(totalPixels / maxSamples));
  const samples: [number, number, number][] = [];
  let lumSum = 0;
  let lumSqSum = 0;
  let satSum = 0;
  let hueSin = 0;
  let hueCos = 0;

  for (let i = 0; i < totalPixels; i += stride) {
    const idx = i * 4;
    if (pixels[idx + 3] < 24) continue;
    const r = pixels[idx];
    const g = pixels[idx + 1];
    const b = pixels[idx + 2];
    samples.push([r, g, b]);

    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    lumSum += lum;
    lumSqSum += lum * lum;
    const hsb = rgbToHsb({ r, g, b });
    satSum += hsb.s;
    if (hsb.s > 10) {
      const hr = (hsb.h * Math.PI) / 180;
      hueSin += Math.sin(hr) * hsb.s;
      hueCos += Math.cos(hr) * hsb.s;
    }
  }

  if (samples.length === 0) {
    return {
      palette: ['#27272A', '#3B82F6', '#F59E0B', '#F4F4F5', '#71717A', '#10B981'],
      avgLuminance: 0.5,
      contrastScore: 0.4,
      avgSaturation: 40,
      dominantHue: 210,
    };
  }

  const count = samples.length;
  const avgLum = lumSum / count;
  const lumVariance = Math.max(0, lumSqSum / count - avgLum * avgLum);
  const contrastScore = clamp(Math.sqrt(lumVariance) * 3.2, 0, 1);
  const avgSat = satSum / count;
  let domHue = (Math.atan2(hueSin, hueCos) * 180) / Math.PI;
  if (domHue < 0) domHue += 360;

  // Deterministic evenly-spaced initialization
  const centroids: [number, number, number][] = [];
  const actualK = Math.min(k, samples.length);
  for (let c = 0; c < actualK; c++) {
    const s = samples[Math.floor((c * samples.length) / actualK)];
    centroids.push([s[0], s[1], s[2]]);
  }

  const clusterCounts = new Int32Array(actualK);

  for (let iter = 0; iter < 8; iter++) {
    const sums = Array.from({ length: actualK }, () => [0, 0, 0]);
    clusterCounts.fill(0);

    for (let i = 0; i < samples.length; i++) {
      const [r, g, b] = samples[i];
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let c = 0; c < actualK; c++) {
        const dr = r - centroids[c][0];
        const dg = g - centroids[c][1];
        const db = b - centroids[c][2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bestDist) {
          bestDist = d;
          bestIdx = c;
        }
      }
      sums[bestIdx][0] += r;
      sums[bestIdx][1] += g;
      sums[bestIdx][2] += b;
      clusterCounts[bestIdx]++;
    }

    for (let c = 0; c < actualK; c++) {
      if (clusterCounts[c] > 0) {
        centroids[c][0] = sums[c][0] / clusterCounts[c];
        centroids[c][1] = sums[c][1] / clusterCounts[c];
        centroids[c][2] = sums[c][2] / clusterCounts[c];
      }
    }
  }

  const sorted = centroids
    .map((rgb, idx) => ({ rgb, count: clusterCounts[idx] }))
    .sort((a, b) => b.count - a.count)
    .map((item) => rgbToHex({ r: item.rgb[0], g: item.rgb[1], b: item.rgb[2] }));

  return {
    palette: sorted,
    avgLuminance: Number(avgLum.toFixed(3)),
    contrastScore: Number(contrastScore.toFixed(3)),
    avgSaturation: Math.round(avgSat),
    dominantHue: Math.round(domHue),
  };
}

/** Generate 8 harmonious 60-30-10 Colorway variants from a StyleDNA or palette */
export function generateColorwayVariants(basePalette: string[]): ColorwayVariant[] {
  const safePalette =
    basePalette.length >= 3 ? basePalette : ['#1E293B', '#3B82F6', '#F59E0B', '#F8FAFC', '#64748B'];
  const anchorOklch = rgbToOklch(hexToRgb(safePalette[1] || safePalette[0]));

  const rules: { name: string; rule: string; shifts: [number, number, number]; lBias: [number, number, number] }[] = [
    { name: '原典平衡 60-30-10', rule: '原始萃取順位', shifts: [0, 0, 0], lBias: [0.22, 0.56, 0.72] },
    { name: '互補張力對比', rule: 'Complementary +180°', shifts: [0, 15, 180], lBias: [0.18, 0.48, 0.74] },
    { name: '鄰近和諧暖韻', rule: 'Analogous ±28°', shifts: [-18, 12, 32], lBias: [0.24, 0.58, 0.78] },
    { name: '分裂互補編輯風', rule: 'Split-Complementary', shifts: [0, 150, 210], lBias: [0.2, 0.52, 0.72] },
    { name: '三元均勻撞色', rule: 'OKLCH Triadic 120°', shifts: [0, 120, 240], lBias: [0.22, 0.54, 0.74] },
    { name: '極簡亮調紙本', rule: 'High-Key Editorial', shifts: [0, 20, -35], lBias: [0.92, 0.62, 0.45] },
    { name: '深邃電影夜色', rule: 'Low-Key Cinematic', shifts: [-15, 165, 35], lBias: [0.14, 0.36, 0.76] },
    { name: '莫蘭迪低彩粉彩', rule: 'Muted Low-Chroma', shifts: [10, 45, 195], lBias: [0.82, 0.64, 0.48] },
  ];

  return rules.map((r, idx) => {
    const dom = rgbToHex(
      oklchToRgb({
        l: r.lBias[0],
        c: idx === 7 ? 0.04 : idx === 5 ? 0.025 : clamp(anchorOklch.c * 0.45, 0.03, 0.12),
        h: (anchorOklch.h + r.shifts[0] + 360) % 360,
      })
    );
    const sec = rgbToHex(
      oklchToRgb({
        l: r.lBias[1],
        c: idx === 7 ? 0.08 : clamp(anchorOklch.c * 0.85, 0.08, 0.19),
        h: (anchorOklch.h + r.shifts[1] + 360) % 360,
      })
    );
    const acc = rgbToHex(
      oklchToRgb({
        l: r.lBias[2],
        c: idx === 7 ? 0.11 : clamp(Math.max(anchorOklch.c, 0.16), 0.14, 0.24),
        h: (anchorOklch.h + r.shifts[2] + 360) % 360,
      })
    );
    const mid1 = mixPigmentKubelkaMunk(dom, sec, 0.45);
    const mid2 = mixRgbOptical(sec, acc, 0.5);
    return {
      id: `cw-${idx}`,
      name: r.name,
      rule: r.rule,
      dominant60: dom,
      secondary30: sec,
      accent10: acc,
      palette: [dom, mid1, sec, mid2, acc],
    };
  });
}

/**
 * Analyze 1-15 reference images to detect Common Genes, Style Conflicts,
 * and generate 4 tailored multiple-choice questions to converge the user's MasterStyleDNA.
 */
export function analyzeStyleReferences(refs: StyleReferenceImage[]): {
  commonGenes: string[];
  conflicts: string[];
  questions: StyleConflictQuestion[];
} {
  const active = refs.filter((r) => r.enabled && r.weight > 0);
  if (active.length === 0) {
    return {
      commonGenes: ['尚未啟用任何參考圖，請導入參考圖或載入內建範例。'],
      conflicts: [],
      questions: [],
    };
  }

  const lums = active.map((r) => r.avgLuminance);
  const sats = active.map((r) => r.avgSaturation);
  const hues = active.map((r) => r.dominantHue);
  const contrasts = active.map((r) => r.contrastScore);

  const lumSpan = Math.max(...lums) - Math.min(...lums);
  const satSpan = Math.max(...sats) - Math.min(...sats);
  const avgLum = lums.reduce((a, b) => a + b, 0) / lums.length;
  const avgContrast = contrasts.reduce((a, b) => a + b, 0) / contrasts.length;

  // Hue spread calculation
  let maxHueDiff = 0;
  for (let i = 0; i < hues.length; i++) {
    for (let j = i + 1; j < hues.length; j++) {
      const diff = Math.abs(hues[i] - hues[j]);
      maxHueDiff = Math.max(maxHueDiff, Math.min(diff, 360 - diff));
    }
  }

  const commonGenes: string[] = [];
  if (avgContrast > 0.55) commonGenes.push('高明暗張力與清晰剪影階層');
  else commonGenes.push('柔和過渡與中階調氛圍控制');

  if (avgLum < 0.42) commonGenes.push('深色沉浸基調與局部亮點視覺導引');
  else if (avgLum > 0.62) commonGenes.push('高明度留白美學與通透空氣感');
  else commonGenes.push('均衡中性灰底與穩健視覺重心');

  if (satSpan < 25) commonGenes.push('跨圖彩度一致，色域容易統一收斂');
  else commonGenes.push('兼具低彩度背景襯托與高彩度視覺焦點');

  const conflicts: string[] = [];
  if (maxHueDiff > 90) {
    conflicts.push(`色相跨度達 ${Math.round(maxHueDiff)}°（冷暖色系並存），需決定主導色溫軸線`);
  }
  if (lumSpan > 0.28) {
    conflicts.push(`明度基調落差達 ${Math.round(lumSpan * 100)}%（亮調與暗調混搭）`);
  }
  if (satSpan > 30) {
    conflicts.push(`彩度分歧顯著（最低 ${Math.min(...sats)}% 至最高 ${Math.max(...sats)}%）`);
  }
  if (conflicts.length === 0) {
    conflicts.push('各圖基因高度相容，僅需微調筆觸質感與留白節奏');
  }

  const questions: StyleConflictQuestion[] = [
    {
      id: 'q-hue-axis',
      title: '1. 色相與冷暖主軸收斂',
      conflictSummary:
        maxHueDiff > 90
          ? `偵測到參考圖間色相跨越 ${Math.round(maxHueDiff)}°，應以何種色溫結構作為 60% 主底色？`
          : '參考圖色相集中，您希望擴展互補點綴色或維持單色系純粹感？',
      options: [
        { id: 'warm-dominant', label: '暖色主導 ＋ 冷色陰影點綴', bias: 'warm' },
        { id: 'cool-dominant', label: '冷色主導 ＋ 暖金高光點綴', bias: 'cool' },
        { id: 'neutral-accent', label: '中性灰底 ＋ 高彩度 10% 視覺焦點', bias: 'neutral' },
      ],
      selectedOptionId: 'cool-dominant',
      customNote: '',
    },
    {
      id: 'q-value-curve',
      title: '2. 明度階調與對比曲線',
      conflictSummary:
        lumSpan > 0.25
          ? '參考圖同時包含高明度通透畫面與深色戲劇光影，請指定最終明度策略：'
          : '請微調最終畫面的暗部壓縮與高光溢出比例：',
      options: [
        { id: 'high-contrast', label: '戲劇高對比（深黑底 ＋ 銳利高光）', bias: 'dramatic' },
        { id: 'film-matte', label: '膠片霧面感（抬升暗部、柔和高光）', bias: 'matte' },
        { id: 'bright-airy', label: '日系通透亮調（高明度低黑階）', bias: 'airy' },
      ],
      selectedOptionId: 'film-matte',
      customNote: '',
    },
    {
      id: 'q-texture-brush',
      title: '3. 筆觸肌理與網點質感',
      conflictSummary: '跨圖筆觸維度權重分配，您偏好的表面材質語彙是？',
      options: [
        { id: 'painterly', label: '厚塗油畫／水彩紙纖維肌理', bias: 'painterly' },
        { id: 'editorial-grain', label: '細膩印刷顆粒 ＋ Risograph 網點', bias: 'grain' },
        { id: 'clean-vector', label: '俐落向量色塊與平滑漸層', bias: 'clean' },
      ],
      selectedOptionId: 'editorial-grain',
      customNote: '',
    },
    {
      id: 'q-semantic-priority',
      title: '4. 背景／人／事／物 四維語意重心',
      conflictSummary: '當套用至批次工坊與自動上色時，哪個語意層優先獲得最高彩度與對比？',
      options: [
        { id: 'person-focus', label: '人物主體優先（背景降彩退後）', bias: 'person' },
        { id: 'object-focus', label: '關鍵物件／產品優先（質感銳利）', bias: 'object' },
        { id: 'bg-atmosphere', label: '場景氛圍與光影環境一體融合', bias: 'background' },
      ],
      selectedOptionId: 'person-focus',
      customNote: '',
    },
  ];

  return { commonGenes, conflicts, questions };
}

/** Synthesize a complete MasterStyleDNA from weighted reference images + Q&A convergence */
export function synthesizeMasterStyleDNA(
  name: string,
  refs: StyleReferenceImage[],
  questions: StyleConflictQuestion[]
): MasterStyleDNA {
  const active = refs.filter((r) => r.enabled && r.weight > 0);
  const analysis = analyzeStyleReferences(active);

  const weightedColors: { hex: string; score: number; oklch: OKLCH }[] = [];
  let totalWeight = 0;
  let weightedLum = 0;
  let weightedContrast = 0;
  let weightedWhitespace = 0;

  for (const ref of active) {
    const w = ref.weight / 100;
    const hueW = ref.dimensions.hueGamut / 100;
    totalWeight += w;
    weightedLum += ref.avgLuminance * w * (ref.dimensions.valueContrast / 100 + 0.2);
    weightedContrast += ref.contrastScore * w;
    weightedWhitespace += (ref.dimensions.compositionWhitespace / 100) * w;

    ref.extractedPalette.forEach((hex, idx) => {
      const rankWeight = Math.max(0.25, 1 - idx * 0.14);
      weightedColors.push({
        hex,
        score: w * (0.4 + hueW) * rankWeight,
        oklch: rgbToOklch(hexToRgb(hex)),
      });
    });
  }

  // Apply Q&A biases
  const answerMap = new Map(questions.map((q) => [q.id, q.selectedOptionId]));
  const huePref = answerMap.get('q-hue-axis') || 'cool-dominant';
  const valPref = answerMap.get('q-value-curve') || 'film-matte';
  const texPref = answerMap.get('q-texture-brush') || 'editorial-grain';
  const semPref = answerMap.get('q-semantic-priority') || 'person-focus';

  // Deduplicate & adjust colors in OKLCH
  const adjusted: string[] = [];
  const sortedCandidates = [...weightedColors].sort((a, b) => b.score - a.score);

  for (const item of sortedCandidates) {
    let { l, c, h } = item.oklch;
    if (huePref === 'warm-dominant') h = (h * 0.75 + 38 * 0.25) % 360;
    if (huePref === 'cool-dominant') h = (h * 0.75 + 220 * 0.25) % 360;
    if (huePref === 'neutral-accent' && adjusted.length < 2) c *= 0.45;
    if (valPref === 'bright-airy') l = clamp(l * 0.75 + 0.22, 0.18, 0.95);
    if (valPref === 'high-contrast') l = l < 0.5 ? clamp(l * 0.78, 0.08, 0.45) : clamp(l * 1.15, 0.55, 0.96);

    const outHex = rgbToHex(oklchToRgb({ l, c, h }));
    if (!adjusted.includes(outHex)) adjusted.push(outHex);
    if (adjusted.length >= 8) break;
  }

  while (adjusted.length < 6) {
    const base = adjusted[0] || '#27272A';
    const o = rgbToOklch(hexToRgb(base));
    adjusted.push(
      rgbToHex(
        oklchToRgb({
          l: clamp(0.2 + adjusted.length * 0.13, 0.15, 0.92),
          c: clamp(o.c + 0.04, 0.04, 0.2),
          h: (o.h + adjusted.length * 42) % 360,
        })
      )
    );
  }

  // Build Gamut Mask polygon from synthesized palette hues/saturations
  const gamutPolygon: GamutMaskPoint[] = adjusted
    .slice(0, 5)
    .map((hex) => {
      const hsb = rgbToHsb(hexToRgb(hex));
      return {
        angle: hsb.h,
        radius: clamp(Math.max(0.25, hsb.s / 100 + 0.12), 0.25, 0.95),
      };
    })
    .sort((a, b) => a.angle - b.angle);

  const anchor = rgbToOklch(hexToRgb(adjusted[1] || adjusted[0]));
  const avgC = totalWeight > 0 ? weightedContrast / totalWeight : 0.55;
  const avgL = totalWeight > 0 ? weightedLum / totalWeight : 0.5;
  const avgWs = totalWeight > 0 ? weightedWhitespace / totalWeight : 0.6;

  return {
    id: `dna-${Date.now()}`,
    name: name.trim() || 'Coloroox 綜合風格 DNA',
    createdAt: new Date().toISOString(),
    primaryColors: [adjusted[0], adjusted[1], adjusted[2]],
    fullPalette: adjusted,
    oklchAnchor: anchor,
    toneCurve: {
      shadows: valPref === 'film-matte' ? 14 : valPref === 'high-contrast' ? -18 : 6,
      midtones: Math.round((avgL - 0.5) * 30),
      highlights: valPref === 'bright-airy' ? 16 : valPref === 'high-contrast' ? 20 : -4,
      contrast: Math.round(
        (valPref === 'high-contrast' ? 32 : valPref === 'film-matte' ? 8 : 14) + avgC * 20
      ),
    },
    lightingMood:
      huePref === 'warm-dominant'
        ? '黃金漫射暖光與深冷陰影'
        : huePref === 'cool-dominant'
          ? '北窗冷冽漫射光與琥珀反光'
          : '中性攝影棚柔光與高彩焦點',
    textureProfile:
      texPref === 'painterly'
        ? '水彩冷壓紙纖維 ＋ 厚塗筆觸邊緣'
        : texPref === 'clean-vector'
          ? '精密向量平滑曲面 ＋ 柔光漸層'
          : '細緻底片顆粒 ＋ 孔版疊印網點',
    compositionDensity: Math.round(clamp(avgWs * 100, 20, 90)),
    semanticGuide: {
      background:
        semPref === 'bg-atmosphere'
          ? '以主導色與大氣光影一體成形，保留層次景深'
          : '採用 60% 低彩主底色，柔化細節以凸顯前景',
      person:
        semPref === 'person-focus'
          ? '保留自然膚色色域並以 10% 點綴色強化服飾與眼神光'
          : '與環境色溫協調統一，呈現插畫剪影節奏',
      event: '以動勢線條與明暗斜向切割強化敘事張力',
      object:
        semPref === 'object-focus'
          ? '提升材質高光與局部微對比，成為視覺第一錨點'
          : '服從整體色域遮罩，作為 30% 輔助色支撐',
    },
    commonGenes: analysis.commonGenes,
    resolvedConflicts: questions.map(
      (q) =>
        `${q.title} → ${q.options.find((o) => o.id === q.selectedOptionId)?.label ?? ''}${q.customNote ? `（補充：${q.customNote}）` : ''}`
    ),
    gamutPolygon,
  };
}

/** Map a source pixel color onto a target palette by perceptual luminance rank (Live Recolor) */
export function remapColorToPalette(rgb: RGB, targetPalette: string[], strength = 1): RGB {
  if (targetPalette.length === 0) return rgb;
  const sortedTarget = [...targetPalette]
    .map((h) => {
      const c = hexToRgb(h);
      return { rgb: c, lum: getRelativeLuminance(c) };
    })
    .sort((a, b) => a.lum - b.lum);

  const srcLum = getRelativeLuminance(rgb);
  const pos = clamp(srcLum, 0, 1) * (sortedTarget.length - 1);
  const idx0 = Math.floor(pos);
  const idx1 = Math.min(sortedTarget.length - 1, idx0 + 1);
  const frac = pos - idx0;

  const targetR = sortedTarget[idx0].rgb.r * (1 - frac) + sortedTarget[idx1].rgb.r * frac;
  const targetG = sortedTarget[idx0].rgb.g * (1 - frac) + sortedTarget[idx1].rgb.g * frac;
  const targetB = sortedTarget[idx0].rgb.b * (1 - frac) + sortedTarget[idx1].rgb.b * frac;

  const s = clamp(strength, 0, 1);
  return {
    r: Math.round(rgb.r * (1 - s) + targetR * s),
    g: Math.round(rgb.g * (1 - s) + targetG * s),
    b: Math.round(rgb.b * (1 - s) + targetB * s),
  };
}
