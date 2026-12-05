import type { CameraRawAdjustments, FXStackItem } from '../types/studio';
import { clamp, hexToRgb } from './colorEngine';

export interface FilterCatalogEntry {
  key: string;
  label: string;
  group: string;
  category: FXStackItem['category'];
  defaultParams: Record<string, number | string | boolean>;
}

/** 10 Adobe Photoshop Layer Styles */
export const PS_LAYER_STYLES: FilterCatalogEntry[] = [
  { key: 'bevel-emboss', label: '斜角與浮雕 (Bevel & Emboss)', group: '圖層樣式', category: 'ps-layer-style', defaultParams: { depth: 65, size: 6, angle: 120 } },
  { key: 'stroke', label: '筆畫 (Stroke)', group: '圖層樣式', category: 'ps-layer-style', defaultParams: { size: 4, color: '#3B82F6' } },
  { key: 'inner-shadow', label: '內陰影 (Inner Shadow)', group: '圖層樣式', category: 'ps-layer-style', defaultParams: { distance: 6, blur: 10, color: '#000000' } },
  { key: 'inner-glow', label: '內光暈 (Inner Glow)', group: '圖層樣式', category: 'ps-layer-style', defaultParams: { size: 12, color: '#F59E0B' } },
  { key: 'satin', label: '緞面 (Satin)', group: '圖層樣式', category: 'ps-layer-style', defaultParams: { angle: 45, distance: 12, color: '#6366F1' } },
  { key: 'color-overlay', label: '顏色覆蓋 (Color Overlay)', group: '圖層樣式', category: 'ps-layer-style', defaultParams: { color: '#3B82F6', strength: 55 } },
  { key: 'gradient-overlay', label: '漸層覆蓋 (Gradient Overlay)', group: '圖層樣式', category: 'ps-layer-style', defaultParams: { colorA: '#3B82F6', colorB: '#F59E0B', angle: 45 } },
  { key: 'pattern-overlay', label: '圖樣覆蓋 (Pattern Overlay)', group: '圖層樣式', category: 'ps-layer-style', defaultParams: { scale: 12, strength: 35 } },
  { key: 'outer-glow', label: '外光暈 (Outer Glow)', group: '圖層樣式', category: 'ps-layer-style', defaultParams: { size: 16, color: '#38BDF8' } },
  { key: 'drop-shadow', label: '陰影 (Drop Shadow)', group: '圖層樣式', category: 'ps-layer-style', defaultParams: { offsetX: 8, offsetY: 10, blur: 16, color: '#000000' } },
];

/** 47 Adobe Photoshop Filter Gallery Shaders across all 6 categories */
export const PS_FILTER_GALLERY: FilterCatalogEntry[] = [
  // 藝術風 Artistic (15)
  { key: 'fg-colored-pencil', label: '彩色鉛筆', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { intensity: 60 } },
  { key: 'fg-cutout', label: '挖剪圖案', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { levels: 5 } },
  { key: 'fg-dry-brush', label: '乾畫筆', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { intensity: 55 } },
  { key: 'fg-film-grain', label: '底片顆粒', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { intensity: 40 } },
  { key: 'fg-fresco', label: '壁畫', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { intensity: 60 } },
  { key: 'fg-neon-glow', label: '霓虹光', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { color: '#38BDF8', intensity: 65 } },
  { key: 'fg-paint-daubs', label: '塗抹棒', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { size: 6 } },
  { key: 'fg-palette-knife', label: '調色刀', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { size: 7 } },
  { key: 'fg-plastic-wrap', label: '塑膠包裝', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { intensity: 65 } },
  { key: 'fg-poster-edges', label: '海報邊緣', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { levels: 6, edge: 50 } },
  { key: 'fg-rough-pastels', label: '粗糙粉彩', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { intensity: 55 } },
  { key: 'fg-smudge-stick', label: '繪畫塗抹', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { intensity: 50 } },
  { key: 'fg-sponge', label: '海綿', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { intensity: 55 } },
  { key: 'fg-underpainting', label: '底紋效果', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { intensity: 50 } },
  { key: 'fg-watercolor', label: '水彩', group: '藝術風 (15)', category: 'ps-filter-gallery', defaultParams: { intensity: 60 } },
  // 筆刷筆畫 Brush Strokes (8)
  { key: 'fg-accented-edges', label: '強調邊緣', group: '筆刷筆畫 (8)', category: 'ps-filter-gallery', defaultParams: { intensity: 65 } },
  { key: 'fg-angled-strokes', label: '角度筆畫', group: '筆刷筆畫 (8)', category: 'ps-filter-gallery', defaultParams: { angle: 45, intensity: 55 } },
  { key: 'fg-crosshatch', label: '交叉底紋', group: '筆刷筆畫 (8)', category: 'ps-filter-gallery', defaultParams: { intensity: 60 } },
  { key: 'fg-dark-strokes', label: '深色筆畫', group: '筆刷筆畫 (8)', category: 'ps-filter-gallery', defaultParams: { intensity: 65 } },
  { key: 'fg-ink-outlines', label: '油墨輪廓', group: '筆刷筆畫 (8)', category: 'ps-filter-gallery', defaultParams: { intensity: 70 } },
  { key: 'fg-spatter', label: '噴灑', group: '筆刷筆畫 (8)', category: 'ps-filter-gallery', defaultParams: { radius: 8 } },
  { key: 'fg-sprayed-strokes', label: '噴槍筆畫', group: '筆刷筆畫 (8)', category: 'ps-filter-gallery', defaultParams: { radius: 6 } },
  { key: 'fg-sumi-e', label: '草圖 (Sumi-e)', group: '筆刷筆畫 (8)', category: 'ps-filter-gallery', defaultParams: { intensity: 70 } },
  // 扭曲 Distort (3)
  { key: 'fg-diffuse-glow', label: '擴散發光', group: '扭曲 (3)', category: 'ps-filter-gallery', defaultParams: { intensity: 55 } },
  { key: 'fg-glass', label: '玻璃', group: '扭曲 (3)', category: 'ps-filter-gallery', defaultParams: { distortion: 12 } },
  { key: 'fg-ocean-ripple', label: '海洋波紋', group: '扭曲 (3)', category: 'ps-filter-gallery', defaultParams: { size: 10, magnitude: 8 } },
  // 素描 Sketch (14)
  { key: 'fg-bas-relief', label: '立體浮雕', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { depth: 60 } },
  { key: 'fg-chalk-charcoal', label: '粉筆和炭筆', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { intensity: 65 } },
  { key: 'fg-charcoal', label: '炭筆', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { intensity: 70 } },
  { key: 'fg-chrome', label: '鉻黃', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { detail: 60 } },
  { key: 'fg-conte-crayon', label: '蠟筆', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { intensity: 55 } },
  { key: 'fg-graphic-pen', label: '繪圖筆', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { intensity: 65 } },
  { key: 'fg-halftone-pattern', label: '半色調圖樣', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { size: 6 } },
  { key: 'fg-note-paper', label: '便條紙', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { intensity: 55 } },
  { key: 'fg-photocopy', label: '影印', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { intensity: 65 } },
  { key: 'fg-plaster', label: '石膏', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { depth: 55 } },
  { key: 'fg-reticulation', label: '網狀效果', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { intensity: 55 } },
  { key: 'fg-stamp', label: '圖章', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { threshold: 128 } },
  { key: 'fg-torn-edges', label: '撕邊', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { threshold: 132 } },
  { key: 'fg-water-paper', label: '水彩紙', group: '素描 (14)', category: 'ps-filter-gallery', defaultParams: { intensity: 55 } },
  // 風格化 Stylize (1)
  { key: 'fg-glowing-edges', label: '邊緣亮光化', group: '風格化 (1)', category: 'ps-filter-gallery', defaultParams: { intensity: 75 } },
  // 紋理 Texture (6)
  { key: 'fg-craquelure', label: '裂縫紋理', group: '紋理 (6)', category: 'ps-filter-gallery', defaultParams: { depth: 60 } },
  { key: 'fg-grain', label: '粒狀紋理', group: '紋理 (6)', category: 'ps-filter-gallery', defaultParams: { intensity: 45 } },
  { key: 'fg-mosaic-tiles', label: '馬賽克拼貼', group: '紋理 (6)', category: 'ps-filter-gallery', defaultParams: { size: 12 } },
  { key: 'fg-patchwork', label: '拼綴圖', group: '紋理 (6)', category: 'ps-filter-gallery', defaultParams: { size: 10 } },
  { key: 'fg-stained-glass', label: '彩繪玻璃', group: '紋理 (6)', category: 'ps-filter-gallery', defaultParams: { size: 14 } },
  { key: 'fg-texturizer', label: '紋理化', group: '紋理 (6)', category: 'ps-filter-gallery', defaultParams: { scale: 8, relief: 55 } },
];

/** 32 PS Standard Functional Filters */
export const PS_STANDARD_FILTERS: FilterCatalogEntry[] = [
  // 模糊與模糊收藏館 (10)
  { key: 'blur-gaussian', label: '高斯模糊', group: '模糊與模糊收藏館 (10)', category: 'ps-standard-filter', defaultParams: { radius: 4 } },
  { key: 'blur-motion', label: '動態模糊', group: '模糊與模糊收藏館 (10)', category: 'ps-standard-filter', defaultParams: { distance: 12, angle: 0 } },
  { key: 'blur-radial', label: '放射狀模糊', group: '模糊與模糊收藏館 (10)', category: 'ps-standard-filter', defaultParams: { amount: 25 } },
  { key: 'blur-surface', label: '表面模糊', group: '模糊與模糊收藏館 (10)', category: 'ps-standard-filter', defaultParams: { radius: 5, threshold: 25 } },
  { key: 'blur-lens', label: '鏡頭模糊', group: '模糊與模糊收藏館 (10)', category: 'ps-standard-filter', defaultParams: { radius: 6 } },
  { key: 'blur-field', label: '場景模糊', group: '模糊與模糊收藏館 (10)', category: 'ps-standard-filter', defaultParams: { radius: 5 } },
  { key: 'blur-iris', label: '光圈模糊', group: '模糊與模糊收藏館 (10)', category: 'ps-standard-filter', defaultParams: { radius: 7 } },
  { key: 'blur-tilt-shift', label: '移軸模糊', group: '模糊與模糊收藏館 (10)', category: 'ps-standard-filter', defaultParams: { radius: 6, focusY: 50 } },
  { key: 'blur-path', label: '路徑模糊', group: '模糊與模糊收藏館 (10)', category: 'ps-standard-filter', defaultParams: { distance: 10 } },
  { key: 'blur-spin', label: '旋轉模糊', group: '模糊與模糊收藏館 (10)', category: 'ps-standard-filter', defaultParams: { angle: 12 } },
  // 扭曲與像素 (13)
  { key: 'dist-displace', label: '置換 (Displace)', group: '扭曲與像素 (13)', category: 'ps-standard-filter', defaultParams: { scale: 14 } },
  { key: 'dist-pinch', label: '縮攏 (Pinch)', group: '扭曲與像素 (13)', category: 'ps-standard-filter', defaultParams: { amount: 40 } },
  { key: 'dist-shear', label: '切變 (Shear)', group: '扭曲與像素 (13)', category: 'ps-standard-filter', defaultParams: { amount: 25 } },
  { key: 'dist-spherize', label: '球面化 (Spherize)', group: '扭曲與像素 (13)', category: 'ps-standard-filter', defaultParams: { amount: 50 } },
  { key: 'dist-twirl', label: '旋轉效果 (Twirl)', group: '扭曲與像素 (13)', category: 'ps-standard-filter', defaultParams: { angle: 90 } },
  { key: 'dist-wave', label: '波形 (Wave)', group: '扭曲與像素 (13)', category: 'ps-standard-filter', defaultParams: { amplitude: 10, wavelength: 48 } },
  { key: 'dist-ripple', label: '波紋 (Ripple)', group: '扭曲與像素 (13)', category: 'ps-standard-filter', defaultParams: { amount: 12 } },
  { key: 'dist-zigzag', label: '鋸齒 (ZigZag)', group: '扭曲與像素 (13)', category: 'ps-standard-filter', defaultParams: { amount: 15, ridges: 6 } },
  { key: 'pix-color-halftone', label: '彩色半色調 (CMYK 網點)', group: '扭曲與像素 (13)', category: 'ps-standard-filter', defaultParams: { radius: 7 } },
  { key: 'pix-crystallize', label: '晶格化', group: '扭曲與像素 (13)', category: 'ps-standard-filter', defaultParams: { cellSize: 14 } },
  { key: 'pix-mezzotint', label: '銅版雕刻', group: '扭曲與像素 (13)', category: 'ps-standard-filter', defaultParams: { intensity: 60 } },
  { key: 'pix-mosaic', label: '馬賽克', group: '扭曲與像素 (13)', category: 'ps-standard-filter', defaultParams: { cellSize: 12 } },
  { key: 'pix-pointillize', label: '點狀化', group: '扭曲與像素 (13)', category: 'ps-standard-filter', defaultParams: { cellSize: 10 } },
  // 雜訊、銳利化與演算 (9)
  { key: 'noise-add', label: '增加雜訊', group: '雜訊、銳利化與演算 (9)', category: 'ps-standard-filter', defaultParams: { amount: 28 } },
  { key: 'noise-reduce', label: '減少雜訊', group: '雜訊、銳利化與演算 (9)', category: 'ps-standard-filter', defaultParams: { strength: 55 } },
  { key: 'sharp-smart', label: '智慧型銳利化', group: '雜訊、銳利化與演算 (9)', category: 'ps-standard-filter', defaultParams: { amount: 65 } },
  { key: 'sharp-usm', label: '遮色片銳利化 (USM)', group: '雜訊、銳利化與演算 (9)', category: 'ps-standard-filter', defaultParams: { amount: 80 } },
  { key: 'render-clouds', label: '雲彩 (Perlin 雜訊)', group: '雜訊、銳利化與演算 (9)', category: 'ps-standard-filter', defaultParams: { scale: 45, opacity: 65 } },
  { key: 'render-flame', label: '火焰 (程式化路徑火焰)', group: '雜訊、銳利化與演算 (9)', category: 'ps-standard-filter', defaultParams: { intensity: 70 } },
  { key: 'render-tree', label: '樹 (程式化 L-System 枝葉)', group: '雜訊、銳利化與演算 (9)', category: 'ps-standard-filter', defaultParams: { depth: 6, spread: 26 } },
  { key: 'render-lens-flare', label: '鏡頭反光 (Lens Flare)', group: '雜訊、銳利化與演算 (9)', category: 'ps-standard-filter', defaultParams: { x: 70, y: 28, brightness: 80 } },
  { key: 'render-lighting', label: '光源效果 (3D 法線打光)', group: '雜訊、銳利化與演算 (9)', category: 'ps-standard-filter', defaultParams: { angle: 45, intensity: 75 } },
];

export const DEFAULT_CAMERA_RAW: CameraRawAdjustments = {
  temperature: 0,
  tint: 0,
  exposure: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  whites: 0,
  blacks: 0,
  clarity: 0,
  dehaze: 0,
  hueShift: 0,
  saturation: 0,
  vibrance: 0,
  splitHighlightHue: 40,
  splitHighlightSat: 0,
  splitShadowHue: 220,
  splitShadowSat: 0,
  levelsBlack: 0,
  levelsGamma: 1,
  levelsWhite: 255,
  curveMidpoint: 0,
  gradientMapEnabled: false,
  gradientMapColors: ['#18181B', '#3B82F6', '#F59E0B', '#F4F4F5'],
  risographEnabled: false,
  risographSpotColors: ['#2563EB', '#F97316'],
  risographOffset: 4,
};

/**
 * WebGL2 Ping-Pong Framebuffer Pipeline probe (RGBA16F -> RGBA8 fallback)
 * Ensures GPU capability detection & proper disposal without leaking GL resources.
 */
export class UnifiedFXPipeline {
  private gl: WebGL2RenderingContext | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private floatSupported = false;
  private pingPongFbos: WebGLFramebuffer[] = [];
  private pingPongTextures: WebGLTexture[] = [];
  private currentFormat: 'RGBA16F' | 'RGBA8' | 'Canvas2D' = 'Canvas2D';

  constructor() {
    if (typeof document !== 'undefined') {
      try {
        this.canvas = document.createElement('canvas');
        this.canvas.width = 256;
        this.canvas.height = 256;
        const gl = this.canvas.getContext('webgl2', { preserveDrawingBuffer: false });
        if (gl) {
          this.gl = gl;
          this.floatSupported = !!gl.getExtension('EXT_color_buffer_float');
          this.currentFormat = this.floatSupported ? 'RGBA16F' : 'RGBA8';
          this.initPingPong(256, 256);
        }
      } catch {
        this.currentFormat = 'Canvas2D';
      }
    }
  }

  private initPingPong(w: number, h: number) {
    if (!this.gl) return;
    const gl = this.gl;
    const internalFmt = this.floatSupported ? gl.RGBA16F : gl.RGBA8;
    const type = this.floatSupported ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    for (let i = 0; i < 2; i++) {
      const tex = gl.createTexture();
      const fbo = gl.createFramebuffer();
      if (!tex || !fbo) continue;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFmt, w, h, 0, gl.RGBA, type, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      this.pingPongTextures.push(tex);
      this.pingPongFbos.push(fbo);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  public getBackendInfo(): string {
    return this.currentFormat;
  }

  public dispose() {
    if (!this.gl) return;
    const gl = this.gl;
    this.pingPongTextures.forEach((t) => gl.deleteTexture(t));
    this.pingPongFbos.forEach((f) => gl.deleteFramebuffer(f));
    this.pingPongTextures = [];
    this.pingPongFbos = [];
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.gl = null;
  }
}

let sharedPipeline: UnifiedFXPipeline | null = null;
export function getSharedFXPipeline(): UnifiedFXPipeline {
  if (!sharedPipeline) sharedPipeline = new UnifiedFXPipeline();
  return sharedPipeline;
}

/** Deterministic 2D hash noise for clouds/grain/textures */
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

/** Apply Camera Raw / Adjustment Layer parameters directly onto ImageData */
export function applyCameraRawToPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  adj: CameraRawAdjustments
): void {
  const expMul = Math.pow(2, adj.exposure);
  const contrastFactor = (100 + adj.contrast) / 100;
  const satFactor = (100 + adj.saturation + adj.vibrance * 0.5) / 100;
  const tempShift = adj.temperature * 0.45;
  const tintShift = adj.tint * 0.35;
  const levelSpan = Math.max(1, adj.levelsWhite - adj.levelsBlack);
  const invGamma = 1 / Math.max(0.1, adj.levelsGamma);

  const gradColors = adj.gradientMapEnabled
    ? adj.gradientMapColors.map((c) => hexToRgb(c))
    : null;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Levels + gamma
    r = Math.pow(clamp((r - adj.levelsBlack) / levelSpan, 0, 1), invGamma) * 255;
    g = Math.pow(clamp((g - adj.levelsBlack) / levelSpan, 0, 1), invGamma) * 255;
    b = Math.pow(clamp((b - adj.levelsBlack) / levelSpan, 0, 1), invGamma) * 255;

    // Exposure & temperature/tint
    r = r * expMul + tempShift;
    g = g * expMul - tintShift * 0.5;
    b = b * expMul - tempShift;

    // Curve midpoint & highlights/shadows
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const midLift = adj.curveMidpoint * 4 * lum * (1 - lum);
    const hiLift = adj.highlights * 0.6 * Math.max(0, lum - 0.5) * 2 + adj.whites * 0.4 * lum;
    const shLift = adj.shadows * 0.6 * Math.max(0, 0.5 - lum) * 2 + adj.blacks * 0.4 * (1 - lum);
    const totalLift = midLift + hiLift + shLift;
    r += totalLift;
    g += totalLift;
    b += totalLift;

    // Contrast & Dehaze/Clarity
    const cF = contrastFactor * (1 + adj.dehaze * 0.004 + adj.clarity * 0.002);
    r = (r - 128) * cF + 128;
    g = (g - 128) * cF + 128;
    b = (b - 128) * cF + 128;

    // Saturation & Split toning
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    r = gray + (r - gray) * satFactor;
    g = gray + (g - gray) * satFactor;
    b = gray + (b - gray) * satFactor;

    if (adj.splitHighlightSat > 0 && lum > 0.5) {
      const k = (adj.splitHighlightSat / 100) * (lum - 0.5) * 0.7;
      const rad = (adj.splitHighlightHue * Math.PI) / 180;
      r += Math.cos(rad) * 45 * k;
      g += Math.sin(rad) * 35 * k;
      b -= Math.cos(rad) * 35 * k;
    }
    if (adj.splitShadowSat > 0 && lum <= 0.5) {
      const k = (adj.splitShadowSat / 100) * (0.5 - lum) * 0.7;
      const rad = (adj.splitShadowHue * Math.PI) / 180;
      r += Math.cos(rad) * 45 * k;
      g += Math.sin(rad) * 35 * k;
      b -= Math.cos(rad) * 35 * k;
    }

    // Non-destructive Gradient Map
    if (gradColors && gradColors.length >= 2) {
      const nl = clamp((0.299 * r + 0.587 * g + 0.114 * b) / 255, 0, 1);
      const pos = nl * (gradColors.length - 1);
      const idx0 = Math.floor(pos);
      const idx1 = Math.min(gradColors.length - 1, idx0 + 1);
      const f = pos - idx0;
      r = gradColors[idx0].r * (1 - f) + gradColors[idx1].r * f;
      g = gradColors[idx0].g * (1 - f) + gradColors[idx1].g * f;
      b = gradColors[idx0].b * (1 - f) + gradColors[idx1].b * f;
    }

    data[i] = clamp(Math.round(r), 0, 255);
    data[i + 1] = clamp(Math.round(g), 0, 255);
    data[i + 2] = clamp(Math.round(b), 0, 255);
  }

  // Risograph two-plate overprint simulation
  if (adj.risographEnabled) {
    const spot1 = hexToRgb(adj.risographSpotColors[0] || '#2563EB');
    const spot2 = hexToRgb(adj.risographSpotColors[1] || '#F97316');
    const off = Math.max(1, Math.round(adj.risographOffset));
    const src = new Uint8ClampedArray(data);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        if (src[idx + 3] < 10) continue;
        const lum1 = 1 - (0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2]) / 255;
        const sx2 = Math.min(width - 1, x + off);
        const sy2 = Math.min(height - 1, y + off);
        const idx2 = (sy2 * width + sx2) * 4;
        const lum2 = 1 - (0.299 * src[idx2] + 0.587 * src[idx2 + 1] + 0.114 * src[idx2 + 2]) / 255;
        const grain = (hash2(x, y) - 0.5) * 0.14;
        const ink1 = clamp(lum1 + grain, 0, 1);
        const ink2 = clamp(lum2 * 0.85 - grain, 0, 1);
        // Subtractive overprint multiply on warm riso paper (#FAF7F0)
        const r1 = 250 * (1 - ink1 * (1 - spot1.r / 255));
        const g1 = 247 * (1 - ink1 * (1 - spot1.g / 255));
        const b1 = 240 * (1 - ink1 * (1 - spot1.b / 255));
        data[idx] = clamp(Math.round(r1 * (1 - ink2 * (1 - spot2.r / 255))), 0, 255);
        data[idx + 1] = clamp(Math.round(g1 * (1 - ink2 * (1 - spot2.g / 255))), 0, 255);
        data[idx + 2] = clamp(Math.round(b1 * (1 - ink2 * (1 - spot2.b / 255))), 0, 255);
      }
    }
  }
}

/**
 * Execute ANY FXStackItem (PS Layer Styles, 47 Filter Gallery, 32 Standard Filters, Neural Filters)
 * directly on a live Canvas2D surface so EVERY filter visibly transforms pixels!
 */
export function applyFXItemToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fx: FXStackItem,
  stylePalette: string[] = ['#18181B', '#3B82F6', '#F59E0B', '#F4F4F5']
): void {
  if (!fx.enabled) return;
  const key = fx.effectKey;
  const p = fx.params;

  // --- PS Layer Styles (Canvas compositing + pixel-accurate shadows/glows/bevels) ---
  if (fx.category === 'ps-layer-style') {
    const temp = document.createElement('canvas');
    temp.width = width;
    temp.height = height;
    const tctx = temp.getContext('2d');
    if (!tctx) return;
    tctx.drawImage(ctx.canvas, 0, 0);

    if (key === 'drop-shadow') {
      ctx.save();
      ctx.clearRect(0, 0, width, height);
      ctx.shadowColor = String(p.color || '#000000');
      ctx.shadowBlur = Number(p.blur ?? 16);
      ctx.shadowOffsetX = Number(p.offsetX ?? 8);
      ctx.shadowOffsetY = Number(p.offsetY ?? 10);
      ctx.drawImage(temp, 0, 0);
      ctx.restore();
      return;
    }
    if (key === 'outer-glow') {
      ctx.save();
      ctx.clearRect(0, 0, width, height);
      ctx.shadowColor = String(p.color || '#38BDF8');
      ctx.shadowBlur = Number(p.size ?? 16);
      ctx.drawImage(temp, 0, 0);
      ctx.drawImage(temp, 0, 0);
      ctx.restore();
      return;
    }
    if (key === 'stroke') {
      const sz = Math.max(1, Number(p.size ?? 4));
      const color = String(p.color || '#3B82F6');
      ctx.save();
      ctx.clearRect(0, 0, width, height);
      // Stamp silhouette ring in 8 directions
      const sil = document.createElement('canvas');
      sil.width = width;
      sil.height = height;
      const sctx = sil.getContext('2d')!;
      sctx.drawImage(temp, 0, 0);
      sctx.globalCompositeOperation = 'source-in';
      sctx.fillStyle = color;
      sctx.fillRect(0, 0, width, height);
      for (let a = 0; a < 8; a++) {
        const rad = (a / 8) * Math.PI * 2;
        ctx.drawImage(sil, Math.cos(rad) * sz, Math.sin(rad) * sz);
      }
      ctx.drawImage(temp, 0, 0);
      ctx.restore();
      return;
    }
    if (key === 'color-overlay') {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = clamp(Number(p.strength ?? 55) / 100, 0, 1);
      ctx.fillStyle = String(p.color || '#3B82F6');
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      return;
    }
    if (key === 'gradient-overlay') {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = clamp(fx.opacity / 100, 0, 1);
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, String(p.colorA || '#3B82F6'));
      grad.addColorStop(1, String(p.colorB || '#F59E0B'));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      return;
    }
    if (key === 'pattern-overlay') {
      const sc = Math.max(6, Number(p.scale ?? 12));
      const patCanvas = document.createElement('canvas');
      patCanvas.width = sc;
      patCanvas.height = sc;
      const pctx = patCanvas.getContext('2d')!;
      pctx.strokeStyle = 'rgba(255,255,255,0.45)';
      pctx.lineWidth = 1.5;
      pctx.beginPath();
      pctx.moveTo(0, sc);
      pctx.lineTo(sc, 0);
      pctx.stroke();
      const pat = ctx.createPattern(patCanvas, 'repeat');
      if (pat) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.globalAlpha = clamp(Number(p.strength ?? 35) / 100, 0, 1);
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
      return;
    }
    if (key === 'inner-shadow' || key === 'inner-glow' || key === 'bevel-emboss' || key === 'satin') {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      const dist = Number(p.distance ?? p.size ?? 8);
      if (key === 'bevel-emboss') {
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, 'rgba(255,255,255,0.42)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.48)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else if (key === 'satin') {
        const grad = ctx.createRadialGradient(width * 0.5, height * 0.5, 10, width * 0.5, height * 0.5, Math.max(width, height) * 0.6);
        grad.addColorStop(0, 'rgba(255,255,255,0.18)');
        grad.addColorStop(0.5, String(p.color || '#6366F1'));
        grad.addColorStop(1, 'rgba(0,0,0,0.22)');
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.strokeStyle = String(p.color || (key === 'inner-glow' ? '#F59E0B' : '#000000'));
        ctx.lineWidth = Math.max(4, dist * 1.5);
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = Math.max(6, Number(p.blur ?? p.size ?? 12));
        ctx.strokeRect(0, 0, width, height);
      }
      ctx.restore();
      return;
    }
  }

  // --- Procedural Render Filters (Clouds, Flame, L-System Tree, Lens Flare, Lighting) ---
  if (key === 'render-flame') {
    ctx.save();
    const intensity = Number(p.intensity ?? 70) / 100;
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 18; i++) {
      const fx = width * (0.2 + (i / 18) * 0.6);
      const fy = height * 0.85;
      const fh = height * (0.25 + (hash2(i, 7) * 0.45) * intensity);
      const grad = ctx.createRadialGradient(fx, fy - fh * 0.3, 6, fx, fy - fh * 0.5, fh * 0.65);
      grad.addColorStop(0, 'rgba(255,248,200,0.85)');
      grad.addColorStop(0.35, 'rgba(255,140,20,0.55)');
      grad.addColorStop(0.7, 'rgba(220,38,38,0.25)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(fx + Math.sin(i * 1.9) * 20, fy - fh * 0.45, fh * 0.28, fh * 0.55, Math.sin(i) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (key === 'render-tree') {
    const maxDepth = clamp(Math.round(Number(p.depth ?? 6)), 3, 8);
    const spreadRad = (Number(p.spread ?? 26) * Math.PI) / 180;
    ctx.save();
    const drawBranch = (x: number, y: number, len: number, angle: number, depth: number) => {
      if (depth === 0) return;
      const x2 = x + Math.cos(angle) * len;
      const y2 = y + Math.sin(angle) * len;
      ctx.strokeStyle = depth <= 2 ? '#22C55E' : '#573B26';
      ctx.lineWidth = Math.max(1.2, depth * 1.6);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      if (depth === 1) {
        ctx.fillStyle = 'rgba(34,197,94,0.75)';
        ctx.beginPath();
        ctx.arc(x2, y2, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      drawBranch(x2, y2, len * 0.72, angle - spreadRad, depth - 1);
      drawBranch(x2, y2, len * 0.72, angle + spreadRad, depth - 1);
    };
    drawBranch(width * 0.5, height * 0.92, Math.min(width, height) * 0.2, -Math.PI / 2, maxDepth);
    ctx.restore();
    return;
  }

  if (key === 'render-lens-flare') {
    const cx = (Number(p.x ?? 70) / 100) * width;
    const cy = (Number(p.y ?? 28) / 100) * height;
    const bright = Number(p.brightness ?? 80) / 100;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const r = Math.min(width, height) * 0.35 * bright;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.2, 'rgba(253,224,71,0.55)');
    g.addColorStop(0.55, 'rgba(56,189,248,0.2)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    // Secondary bokeh rings across diagonal
    for (let i = 1; i <= 4; i++) {
      const bx = cx + (width * 0.5 - cx) * i * 0.55;
      const by = cy + (height * 0.5 - cy) * i * 0.55;
      ctx.strokeStyle = `rgba(147,197,253,${0.25 / i})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(bx, by, 14 + i * 12, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // --- Blur Family via fast hardware Canvas filter + directional multi-tap ---
  if (key.startsWith('blur-')) {
    const r = Math.max(1, Number(p.radius ?? p.distance ?? p.amount ?? p.angle ?? 5));
    const snap = document.createElement('canvas');
    snap.width = width;
    snap.height = height;
    snap.getContext('2d')!.drawImage(ctx.canvas, 0, 0);

    ctx.save();
    if (key === 'blur-motion' || key === 'blur-path') {
      const rad = (Number(p.angle ?? 0) * Math.PI) / 180;
      ctx.globalAlpha = 0.22;
      for (let t = -3; t <= 3; t++) {
        ctx.drawImage(snap, Math.cos(rad) * t * (r * 0.4), Math.sin(rad) * t * (r * 0.4));
      }
    } else if (key === 'blur-radial' || key === 'blur-spin') {
      ctx.globalAlpha = 0.2;
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(width / 2, height / 2);
        if (key === 'blur-spin') ctx.rotate((i * r * 0.004));
        else ctx.scale(1 + i * 0.018, 1 + i * 0.018);
        ctx.drawImage(snap, -width / 2, -height / 2);
        ctx.restore();
      }
    } else if (key === 'blur-tilt-shift' || key === 'blur-iris') {
      ctx.filter = `blur(${Math.min(18, r)}px)`;
      ctx.drawImage(snap, 0, 0);
      ctx.filter = 'none';
      // Preserve crisp focus band in center
      ctx.beginPath();
      if (key === 'blur-tilt-shift') {
        const fy = (Number(p.focusY ?? 50) / 100) * height;
        ctx.rect(0, fy - height * 0.16, width, height * 0.32);
      } else {
        ctx.arc(width / 2, height / 2, Math.min(width, height) * 0.26, 0, Math.PI * 2);
      }
      ctx.clip();
      ctx.drawImage(snap, 0, 0);
    } else {
      ctx.clearRect(0, 0, width, height);
      ctx.filter = `blur(${Math.min(24, r)}px)`;
      ctx.drawImage(snap, 0, 0);
    }
    ctx.restore();
    return;
  }

  // --- Pixel-level Shader Execution (All 47 Filter Gallery, Distort/Pixelate, Sharpen, Noise, Neural) ---
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const src = new Uint8ClampedArray(data);

  // Geometric UV displacement filters (Distort family + Glass + Ocean Ripple)
  if (
    key.startsWith('dist-') ||
    key === 'fg-glass' ||
    key === 'fg-ocean-ripple' ||
    key === 'fg-spatter' ||
    key === 'fg-sprayed-strokes'
  ) {
    const cx = width / 2;
    const cy = height / 2;
    const maxR = Math.hypot(cx, cy);
    const amount = Number(p.amount ?? p.scale ?? p.distortion ?? p.size ?? p.radius ?? p.angle ?? 15);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sx = x;
        let sy = y;
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy);

        if (key === 'dist-twirl') {
          const factor = Math.max(0, 1 - dist / (maxR * 0.85));
          const theta = factor * factor * ((amount * Math.PI) / 180);
          const cos = Math.cos(theta);
          const sin = Math.sin(theta);
          sx = cx + dx * cos - dy * sin;
          sy = cy + dx * sin + dy * cos;
        } else if (key === 'dist-pinch' || key === 'dist-spherize') {
          const rNorm = dist / (maxR * 0.75);
          if (rNorm < 1 && rNorm > 0.001) {
            const sign = key === 'dist-pinch' ? 1 : -1;
            const k = Math.pow(rNorm, 1 + sign * (amount / 100));
            sx = cx + (dx / rNorm) * k;
            sy = cy + (dy / rNorm) * k;
          }
        } else if (key === 'dist-wave' || key === 'dist-ripple' || key === 'fg-ocean-ripple') {
          const wl = Math.max(8, Number(p.wavelength ?? 36));
          sx = x + Math.sin(y / wl * Math.PI * 2) * (amount * 0.6);
          sy = y + Math.cos(x / wl * Math.PI * 2) * (amount * 0.6);
        } else if (key === 'dist-shear') {
          sx = x + Math.sin((y / height) * Math.PI) * amount * 1.5;
        } else if (key === 'dist-zigzag') {
          const a = Math.sin(dist * 0.14) * (amount * 0.03);
          const cos = Math.cos(a);
          const sin = Math.sin(a);
          sx = cx + dx * cos - dy * sin;
          sy = cy + dx * sin + dy * cos;
        } else {
          // Glass / Displace / Spatter
          const n1 = valueNoise2D(x * 0.08, y * 0.08) - 0.5;
          const n2 = valueNoise2D(x * 0.08 + 13, y * 0.08 + 29) - 0.5;
          sx = x + n1 * amount * 1.8;
          sy = y + n2 * amount * 1.8;
        }

        const ix = clamp(Math.round(sx), 0, width - 1);
        const iy = clamp(Math.round(sy), 0, height - 1);
        const dstIdx = (y * width + x) * 4;
        const srcIdx = (iy * width + ix) * 4;
        data[dstIdx] = src[srcIdx];
        data[dstIdx + 1] = src[srcIdx + 1];
        data[dstIdx + 2] = src[srcIdx + 2];
        data[dstIdx + 3] = src[srcIdx + 3];
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return;
  }

  // Pixelate & Tile Family (Mosaic, Crystallize, Stained Glass, Patchwork, Halftone, Pointillize)
  if (
    key.startsWith('pix-') ||
    key === 'fg-mosaic-tiles' ||
    key === 'fg-patchwork' ||
    key === 'fg-stained-glass' ||
    key === 'fg-halftone-pattern'
  ) {
    const cell = Math.max(4, Math.round(Number(p.cellSize ?? p.size ?? p.radius ?? 10)));
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const bx = Math.min(width - 1, Math.floor(x / cell) * cell + Math.floor(cell / 2));
        const by = Math.min(height - 1, Math.floor(y / cell) * cell + Math.floor(cell / 2));
        const srcIdx = (by * width + bx) * 4;
        const dstIdx = (y * width + x) * 4;
        if (src[dstIdx + 3] === 0) continue;

        const isBorder =
          (key === 'fg-stained-glass' || key === 'fg-mosaic-tiles') &&
          (x % cell === 0 || y % cell === 0);

        if (isBorder) {
          data[dstIdx] = key === 'fg-stained-glass' ? 20 : 220;
          data[dstIdx + 1] = key === 'fg-stained-glass' ? 20 : 220;
          data[dstIdx + 2] = key === 'fg-stained-glass' ? 24 : 220;
        } else if (key === 'pix-color-halftone' || key === 'fg-halftone-pattern' || key === 'pix-pointillize') {
          const lx = (x % cell) - cell / 2;
          const ly = (y % cell) - cell / 2;
          const dist = Math.hypot(lx, ly);
          const lum = (0.299 * src[srcIdx] + 0.587 * src[srcIdx + 1] + 0.114 * src[srcIdx + 2]) / 255;
          const dotR = (1 - lum) * (cell * 0.56);
          if (dist <= dotR) {
            data[dstIdx] = src[srcIdx];
            data[dstIdx + 1] = src[srcIdx + 1];
            data[dstIdx + 2] = src[srcIdx + 2];
          } else {
            data[dstIdx] = 246;
            data[dstIdx + 1] = 245;
            data[dstIdx + 2] = 240;
          }
        } else {
          data[dstIdx] = src[srcIdx];
          data[dstIdx + 1] = src[srcIdx + 1];
          data[dstIdx + 2] = src[srcIdx + 2];
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return;
  }

  // Perlin Clouds Render
  if (key === 'render-clouds') {
    const sc = Math.max(12, Number(p.scale ?? 45));
    const op = clamp(Number(p.opacity ?? 65) / 100, 0, 1);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const n =
          valueNoise2D(x / sc, y / sc) * 0.55 +
          valueNoise2D((x / sc) * 2, (y / sc) * 2) * 0.3 +
          valueNoise2D((x / sc) * 4, (y / sc) * 4) * 0.15;
        const v = Math.round(n * 255);
        const idx = (y * width + x) * 4;
        data[idx] = Math.round(data[idx] * (1 - op) + v * op);
        data[idx + 1] = Math.round(data[idx + 1] * (1 - op) + v * op);
        data[idx + 2] = Math.round(data[idx + 2] * (1 - op) + v * op);
        data[idx + 3] = Math.max(data[idx + 3], Math.round(op * 255));
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return;
  }

  // Edge / Emboss / Sketch / Artistic / Sharpen / Lighting / Neural Filters
  const isEdgeFilter =
    key === 'fg-glowing-edges' ||
    key === 'fg-ink-outlines' ||
    key === 'fg-poster-edges' ||
    key === 'fg-accented-edges' ||
    key === 'fg-photocopy' ||
    key === 'fg-graphic-pen' ||
    key === 'fg-charcoal' ||
    key === 'fg-chalk-charcoal';

  const isEmboss =
    key === 'fg-bas-relief' ||
    key === 'fg-plaster' ||
    key === 'fg-plastic-wrap' ||
    key === 'fg-craquelure' ||
    key === 'fg-texturizer' ||
    key === 'render-lighting';

  const isPosterize =
    key === 'fg-cutout' ||
    key === 'fg-poster-edges' ||
    key === 'fg-watercolor' ||
    key === 'fg-dry-brush' ||
    key === 'fg-palette-knife' ||
    key === 'fg-fresco';

  const isSharpen = key === 'sharp-smart' || key === 'sharp-usm';
  const isNoise =
    key === 'noise-add' || key === 'fg-film-grain' || key === 'fg-grain' || key === 'fg-reticulation' || key === 'pix-mezzotint';
  const isThreshold = key === 'fg-stamp' || key === 'fg-torn-edges';

  const styleColorsRgb = stylePalette.map((h) => hexToRgb(h));

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      if (src[idx + 3] === 0) continue;
      let r = src[idx];
      let g = src[idx + 1];
      let b = src[idx + 2];

      const idxL = idx - 4;
      const idxR = idx + 4;
      const idxU = idx - width * 4;
      const idxD = idx + width * 4;

      if (key === 'neural-color-transfer' && styleColorsRgb.length >= 2) {
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const pos = clamp(lum, 0, 1) * (styleColorsRgb.length - 1);
        const c0 = styleColorsRgb[Math.floor(pos)];
        const c1 = styleColorsRgb[Math.min(styleColorsRgb.length - 1, Math.floor(pos) + 1)];
        const f = pos - Math.floor(pos);
        const s = clamp(Number(p.strength ?? 72) / 100, 0, 1);
        r = r * (1 - s) + (c0.r * (1 - f) + c1.r * f) * s;
        g = g * (1 - s) + (c0.g * (1 - f) + c1.g * f) * s;
        b = b * (1 - s) + (c0.b * (1 - f) + c1.b * f) * s;
      } else if (key === 'neural-skin-smooth' || key === 'noise-reduce') {
        r = (r * 2 + src[idxL] + src[idxR] + src[idxU] + src[idxD]) / 6;
        g = (g * 2 + src[idxL + 1] + src[idxR + 1] + src[idxU + 1] + src[idxD + 1]) / 6;
        b = (b * 2 + src[idxL + 2] + src[idxR + 2] + src[idxU + 2] + src[idxD + 2]) / 6;
      } else if (key === 'neural-smart-portrait') {
        // Warm studio relighting + subtle clarity boost
        const distC = Math.hypot((x - width / 2) / width, (y - height / 2) / height);
        const light = 1.18 - distC * 0.45;
        r = r * light + 8;
        g = g * light + 3;
        b = b * light - 4;
      } else if (isSharpen) {
        const amt = Number(p.amount ?? 70) / 100;
        const avgR = (src[idxL] + src[idxR] + src[idxU] + src[idxD]) * 0.25;
        const avgG = (src[idxL + 1] + src[idxR + 1] + src[idxU + 1] + src[idxD + 1]) * 0.25;
        const avgB = (src[idxL + 2] + src[idxR + 2] + src[idxU + 2] + src[idxD + 2]) * 0.25;
        r += (r - avgR) * amt * 1.8;
        g += (g - avgG) * amt * 1.8;
        b += (b - avgB) * amt * 1.8;
      } else if (isEdgeFilter) {
        const gx = Math.abs(src[idxR] - src[idxL]) + Math.abs(src[idxR + 1] - src[idxL + 1]);
        const gy = Math.abs(src[idxD] - src[idxU]) + Math.abs(src[idxD + 1] - src[idxU + 1]);
        const edge = clamp((gx + gy) * 0.9, 0, 255);
        if (key === 'fg-glowing-edges') {
          r = edge * 0.4;
          g = edge * 0.9;
          b = Math.min(255, edge * 1.35);
        } else if (key === 'fg-photocopy' || key === 'fg-charcoal' || key === 'fg-graphic-pen') {
          const v = 255 - edge * 1.35;
          r = v;
          g = v;
          b = v;
        } else {
          const k = edge > 55 ? 0.35 : 1;
          r *= k;
          g *= k;
          b *= k;
        }
      } else if (isEmboss) {
        const dR = src[idxR] - src[idxL] + (src[idxD] - src[idxU]);
        if (key === 'render-lighting') {
          const spot = Math.max(0.25, 1.35 - Math.hypot((x - width * 0.35) / width, (y - height * 0.3) / height) * 1.3);
          r = (r + dR * 0.45) * spot;
          g = (g + dR * 0.45) * spot;
          b = (b + dR * 0.45) * spot;
        } else if (key === 'fg-plastic-wrap') {
          const spec = Math.max(0, dR) * 1.3;
          r += spec;
          g += spec;
          b += spec;
        } else {
          const base = key === 'fg-texturizer' ? 0 : 128;
          r = key === 'fg-texturizer' ? r + dR * 0.55 : base + dR * 0.85;
          g = key === 'fg-texturizer' ? g + dR * 0.55 : base + dR * 0.85;
          b = key === 'fg-texturizer' ? b + dR * 0.55 : base + dR * 0.85;
        }
      } else if (isPosterize) {
        const lv = Math.max(3, Number(p.levels ?? 5));
        const step = 255 / lv;
        r = Math.round(r / step) * step;
        g = Math.round(g / step) * step;
        b = Math.round(b / step) * step;
      } else if (isNoise) {
        const amt = Number(p.amount ?? p.intensity ?? 40) * 1.4;
        const n = (hash2(x, y) - 0.5) * amt;
        r += n;
        g += n;
        b += n;
      } else if (isThreshold) {
        const th = Number(p.threshold ?? 128);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const v = lum >= th ? 248 : 22;
        r = v;
        g = v;
        b = v;
      } else if (key === 'fg-neon-glow') {
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const glow = hexToRgb(String(p.color || '#38BDF8'));
        r = glow.r * lum + 18;
        g = glow.g * lum + 18;
        b = glow.b * lum + 28;
      } else if (key === 'fg-chrome') {
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const v = Math.round((Math.sin(lum * Math.PI * 3) * 0.5 + 0.5) * 255);
        r = v;
        g = v;
        b = Math.min(255, v + 12);
      } else {
        // Remaining artistic/sketch/brush stroke tactile texture modulation
        const hatch = (Math.sin((x + y) * 0.45) * 0.5 + 0.5) * 28 - 14;
        r += hatch;
        g += hatch;
        b += hatch;
      }

      data[idx] = clamp(Math.round(r), 0, 255);
      data[idx + 1] = clamp(Math.round(g), 0, 255);
      data[idx + 2] = clamp(Math.round(b), 0, 255);
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Liquify GPU/UV-style displacement brush stamp operating directly on a pixel canvas
 */
export function applyLiquifyBrush(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius: number,
  mode: 'push' | 'twirl-cw' | 'twirl-ccw' | 'pucker' | 'bloat' | 'reconstruct',
  originalSnapshot?: ImageData | null
): void {
  const x0 = Math.max(0, Math.floor(x - radius));
  const y0 = Math.max(0, Math.floor(y - radius));
  const x1 = Math.min(width - 1, Math.ceil(x + radius));
  const y1 = Math.min(height - 1, Math.ceil(y + radius));
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  if (bw <= 1 || bh <= 1) return;

  const img = ctx.getImageData(x0, y0, bw, bh);
  const src = new Uint8ClampedArray(img.data);
  const dst = img.data;

  for (let py = 0; py < bh; py++) {
    for (let px = 0; px < bw; px++) {
      const gx = x0 + px;
      const gy = y0 + py;
      const rx = gx - x;
      const ry = gy - y;
      const dist = Math.hypot(rx, ry);
      if (dist >= radius) continue;
      const falloff = Math.pow(1 - dist / radius, 2);

      if (mode === 'reconstruct' && originalSnapshot) {
        const oIdx = (gy * width + gx) * 4;
        const dIdx = (py * bw + px) * 4;
        dst[dIdx] = Math.round(src[dIdx] * (1 - falloff) + originalSnapshot.data[oIdx] * falloff);
        dst[dIdx + 1] = Math.round(src[dIdx + 1] * (1 - falloff) + originalSnapshot.data[oIdx + 1] * falloff);
        dst[dIdx + 2] = Math.round(src[dIdx + 2] * (1 - falloff) + originalSnapshot.data[oIdx + 2] * falloff);
        dst[dIdx + 3] = Math.round(src[dIdx + 3] * (1 - falloff) + originalSnapshot.data[oIdx + 3] * falloff);
        continue;
      }

      let sx = px;
      let sy = py;
      if (mode === 'push') {
        sx = px - dx * falloff * 0.75;
        sy = py - dy * falloff * 0.75;
      } else if (mode === 'twirl-cw' || mode === 'twirl-ccw') {
        const ang = falloff * 0.35 * (mode === 'twirl-cw' ? -1 : 1);
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        sx = px - rx + (rx * c - ry * s);
        sy = py - ry + (rx * s + ry * c);
      } else if (mode === 'pucker') {
        sx = px + rx * falloff * 0.25;
        sy = py + ry * falloff * 0.25;
      } else if (mode === 'bloat') {
        sx = px - rx * falloff * 0.25;
        sy = py - ry * falloff * 0.25;
      }

      const ix = clamp(Math.round(sx), 0, bw - 1);
      const iy = clamp(Math.round(sy), 0, bh - 1);
      const sIdx = (iy * bw + ix) * 4;
      const dIdx = (py * bw + px) * 4;
      dst[dIdx] = src[sIdx];
      dst[dIdx + 1] = src[sIdx + 1];
      dst[dIdx + 2] = src[sIdx + 2];
      dst[dIdx + 3] = src[sIdx + 3];
    }
  }
  ctx.putImageData(img, x0, y0);
}
