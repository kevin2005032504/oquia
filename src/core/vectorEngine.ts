import paper from 'paper';
import type {
  FXStackItem,
  VectorLineartStroke,
  VectorPoint,
  VectorShapeItem,
  WarpPresetId,
} from '../types/studio';
import { hexToRgb, rgbToHex } from './colorEngine';

let paperScope: paper.PaperScope | null = null;

function ensurePaperScope(): paper.PaperScope | null {
  if (typeof document === 'undefined') return null;
  if (!paperScope) {
    paperScope = new paper.PaperScope();
    const offscreen = document.createElement('canvas');
    offscreen.width = 1024;
    offscreen.height = 1024;
    paperScope.setup(offscreen);
  }
  paperScope.activate();
  return paperScope;
}

export const WARP_PRESETS: { id: WarpPresetId; label: string }[] = [
  { id: 'arc', label: '弧形 (Arc)' },
  { id: 'arc-lower', label: '下弧形 (Arc Lower)' },
  { id: 'arc-upper', label: '上弧形 (Arc Upper)' },
  { id: 'arch', label: '拱形 (Arch)' },
  { id: 'bulge', label: '凸起 (Bulge)' },
  { id: 'shell-lower', label: '下貝殼 (Shell Lower)' },
  { id: 'shell-upper', label: '上貝殼 (Shell Upper)' },
  { id: 'flag', label: '旗幟 (Flag)' },
  { id: 'wave', label: '波形 (Wave)' },
  { id: 'fish', label: '魚形 (Fish)' },
  { id: 'rise', label: '上升 (Rise)' },
  { id: 'fisheye', label: '魚眼 (Fisheye)' },
  { id: 'inflate', label: '膨脹 (Inflate)' },
  { id: 'squeeze', label: '擠壓 (Squeeze)' },
  { id: 'twist', label: '扭轉 (Twist)' },
];

/**
 * Pure mathematical 15-preset Adobe Illustrator Warp Envelope Deformation.
 * Transforms normalized coordinates u,v in [-1, 1] without destroying original path data.
 */
export function warpPointNormalized(
  u: number,
  v: number,
  preset: WarpPresetId,
  bend: number, // -100..100
  horizontal = true,
  hDistort = 0, // -100..100
  vDistort = 0 // -100..100
): { u: number; v: number } {
  const b = bend / 100;
  let x = horizontal ? u : v;
  let y = horizontal ? v : u;

  // Apply trapezoidal perspective distortion first
  const hd = hDistort / 200;
  const vd = vDistort / 200;
  y *= 1 + x * hd;
  x *= 1 + y * vd;

  let nx = x;
  let ny = y;

  switch (preset) {
    case 'arc': {
      const angle = x * b * 1.15;
      const radius = 1.6 - y * 0.45;
      nx = Math.abs(b) < 0.01 ? x : Math.sin(angle) * radius / Math.max(0.4, Math.abs(b) * 1.15);
      ny = y + (1 - Math.cos(x * Math.PI * 0.5)) * b * 0.65;
      break;
    }
    case 'arc-lower':
      ny = y + ((y + 1) * 0.5) * (1 - x * x) * b * 0.7;
      break;
    case 'arc-upper':
      ny = y - ((1 - y) * 0.5) * (1 - x * x) * b * 0.7;
      break;
    case 'arch':
      ny = y - (1 - x * x) * b * 0.75;
      break;
    case 'bulge':
      ny = y * (1 + (1 - x * x) * b * 0.65);
      break;
    case 'shell-lower':
      ny = y + ((y + 1) * 0.5) * (1 - x * x) * b * 0.85;
      nx = x * (1 + ((y + 1) * 0.5) * b * 0.25);
      break;
    case 'shell-upper':
      ny = y - ((1 - y) * 0.5) * (1 - x * x) * b * 0.85;
      nx = x * (1 + ((1 - y) * 0.5) * b * 0.25);
      break;
    case 'flag':
      ny = y + Math.sin(x * Math.PI) * b * 0.45;
      break;
    case 'wave':
      ny = y + Math.sin(x * Math.PI * 1.5) * b * 0.35;
      nx = x + Math.cos(y * Math.PI) * b * 0.12;
      break;
    case 'fish':
      ny = y * (1 + Math.sin(x * Math.PI * 0.75) * b * 0.65);
      break;
    case 'rise':
      ny = y - x * b * 0.5 + Math.sin(x * Math.PI * 0.5) * b * 0.2;
      break;
    case 'fisheye': {
      const r = Math.hypot(x, y);
      const factor = 1 + (1 - Math.min(1, r)) * b * 0.85;
      nx = x * factor;
      ny = y * factor;
      break;
    }
    case 'inflate': {
      const factor = 1 + (1 - x * x) * (1 - y * y) * b * 0.9;
      nx = x * factor;
      ny = y * factor;
      break;
    }
    case 'squeeze':
      ny = y * (1 - (1 - x * x) * b * 0.55);
      nx = x * (1 + (1 - y * y) * b * 0.35);
      break;
    case 'twist': {
      const r = Math.hypot(x, y);
      const theta = b * Math.PI * 0.85 * Math.max(0, 1 - r * 0.55);
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      nx = x * cos - y * sin;
      ny = x * sin + y * cos;
      break;
    }
  }

  return horizontal ? { u: nx, v: ny } : { u: ny, v: nx };
}

/** Generate polygon vertices for basic primitives so every shape has editable bezier geometry */
export function buildShapeOutlinePoints(shape: VectorShapeItem): VectorPoint[] {
  if (shape.points.length >= 2) return shape.points;
  const { x, y, width: w, height: h } = shape;
  const cx = x + w / 2;
  const cy = y + h / 2;

  if (shape.kind === 'ellipse') {
    const pts: VectorPoint[] = [];
    const segs = 24;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push({ x: cx + Math.cos(a) * (w / 2), y: cy + Math.sin(a) * (h / 2) });
    }
    return pts;
  }

  if (shape.kind === 'polygon') {
    const sides = 6;
    const pts: VectorPoint[] = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
      pts.push({ x: cx + Math.cos(a) * (w / 2), y: cy + Math.sin(a) * (h / 2) });
    }
    return pts;
  }

  if (shape.kind === 'star') {
    const spikes = 5;
    const pts: VectorPoint[] = [];
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 0.5 : 0.22;
      pts.push({ x: cx + Math.cos(a) * w * r, y: cy + Math.sin(a) * h * r });
    }
    return pts;
  }

  // Subdivided rectangle for smooth warping
  const pts: VectorPoint[] = [];
  const steps = 6;
  for (let i = 0; i < steps; i++) pts.push({ x: x + (w * i) / steps, y });
  for (let i = 0; i < steps; i++) pts.push({ x: x + w, y: y + (h * i) / steps });
  for (let i = 0; i < steps; i++) pts.push({ x: x + w - (w * i) / steps, y: y + h });
  for (let i = 0; i < steps; i++) pts.push({ x, y: y + h - (h * i) / steps });
  return pts;
}

/**
 * Evaluate non-destructive AI Vector FX stack (Warp, Distort & Transform, Offset Path, Round Corners, Zig Zag, Roughen, Tweak, Convert to Shape)
 * Returns transformed polygons ready for Canvas2D / SVG rendering without mutating original source paths.
 */
export function evaluateVectorFXStack(
  shape: VectorShapeItem,
  fxStack: FXStackItem[]
): {
  copies: { points: VectorPoint[]; opacityMul: number }[];
  scribbleLines: { x1: number; y1: number; x2: number; y2: number }[];
} {
  let basePts = buildShapeOutlinePoints(shape);
  let xs = basePts.map((p) => p.x);
  let ys = basePts.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const bw = Math.max(1, maxX - minX);
  const bh = Math.max(1, maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  let copies: { points: VectorPoint[]; opacityMul: number }[] = [{ points: basePts, opacityMul: 1 }];
  let scribbleEnabled = !!shape.scribble;
  let scribbleSpacing = 7;

  for (const fx of fxStack) {
    if (!fx.enabled) continue;

    if (fx.category === 'ai-warp') {
      const preset = (fx.params.preset as WarpPresetId) || 'arc';
      const bend = Number(fx.params.bend ?? 35);
      const horizontal = fx.params.horizontal !== false;
      const hDist = Number(fx.params.hDistort ?? 0);
      const vDist = Number(fx.params.vDistort ?? 0);

      copies = copies.map((copy) => ({
        ...copy,
        points: copy.points.map((pt) => {
          const u = ((pt.x - cx) / (bw / 2)) || 0;
          const v = ((pt.y - cy) / (bh / 2)) || 0;
          const warped = warpPointNormalized(u, v, preset, bend, horizontal, hDist, vDist);
          return {
            x: cx + warped.u * (bw / 2),
            y: cy + warped.v * (bh / 2),
          };
        }),
      }));
    }

    if (fx.category === 'ai-distort-transform') {
      if (fx.effectKey === 'zigzag') {
        const size = Number(fx.params.size ?? 10);
        const ridges = Math.max(1, Number(fx.params.ridges ?? 4));
        copies = copies.map((copy) => {
          const out: VectorPoint[] = [];
          const pts = copy.points;
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i];
            const b = pts[(i + 1) % pts.length];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len;
            const ny = dx / len;
            for (let s = 0; s < ridges; s++) {
              const t = s / ridges;
              const sign = s % 2 === 0 ? 1 : -1;
              out.push({
                x: a.x + dx * t + nx * size * sign,
                y: a.y + dy * t + ny * size * sign,
              });
            }
          }
          return { ...copy, points: out };
        });
      } else if (fx.effectKey === 'roughen' || fx.effectKey === 'tweak') {
        const amount = Number(fx.params.size ?? 8);
        copies = copies.map((copy) => ({
          ...copy,
          points: copy.points.map((pt, idx) => {
            const hash1 = Math.sin(idx * 12.9898 + pt.x * 0.13) * 43758.5453;
            const hash2 = Math.cos(idx * 78.233 + pt.y * 0.17) * 24634.6345;
            const jx = (hash1 - Math.floor(hash1) - 0.5) * 2 * amount;
            const jy = (hash2 - Math.floor(hash2) - 0.5) * 2 * amount;
            return { x: pt.x + jx, y: pt.y + jy };
          }),
        }));
      } else if (fx.effectKey === 'pucker-bloat') {
        const pct = Number(fx.params.amount ?? 25) / 100;
        copies = copies.map((copy) => ({
          ...copy,
          points: copy.points.map((pt, idx) => {
            const factor = idx % 2 === 0 ? 1 + pct * 0.5 : 1 - pct * 0.35;
            return {
              x: cx + (pt.x - cx) * factor,
              y: cy + (pt.y - cy) * factor,
            };
          }),
        }));
      } else if (fx.effectKey === 'free-distort') {
        const skewX = Number(fx.params.skewX ?? 15) * 0.01;
        const skewY = Number(fx.params.skewY ?? 0) * 0.01;
        copies = copies.map((copy) => ({
          ...copy,
          points: copy.points.map((pt) => ({
            x: pt.x + (pt.y - cy) * skewX,
            y: pt.y + (pt.x - cx) * skewY,
          })),
        }));
      } else if (fx.effectKey === 'transform') {
        const count = Math.min(24, Math.max(0, Math.round(Number(fx.params.copies ?? 4))));
        const moveX = Number(fx.params.moveX ?? 16);
        const moveY = Number(fx.params.moveY ?? 8);
        const scalePct = Number(fx.params.scale ?? 92) / 100;
        const rotRad = (Number(fx.params.rotate ?? 12) * Math.PI) / 180;

        const baseCopy = copies[0];
        const expanded = [baseCopy];
        for (let c = 1; c <= count; c++) {
          const s = Math.pow(scalePct, c);
          const ang = rotRad * c;
          const cos = Math.cos(ang);
          const sin = Math.sin(ang);
          expanded.push({
            opacityMul: Math.max(0.2, 1 - c * 0.06),
            points: baseCopy.points.map((pt) => {
              const rx = (pt.x - cx) * s;
              const ry = (pt.y - cy) * s;
              return {
                x: cx + rx * cos - ry * sin + moveX * c,
                y: cy + rx * sin + ry * cos + moveY * c,
              };
            }),
          });
        }
        copies = expanded;
      }
    }

    if (fx.category === 'ai-path' && fx.effectKey === 'offset-path') {
      const offsetPx = Number(fx.params.offset ?? 10);
      copies = copies.map((copy) => ({
        ...copy,
        points: copy.points.map((pt) => {
          const dx = pt.x - cx;
          const dy = pt.y - cy;
          const len = Math.hypot(dx, dy) || 1;
          return { x: pt.x + (dx / len) * offsetPx, y: pt.y + (dy / len) * offsetPx };
        }),
      }));
    }

    if (fx.category === 'ai-stylize') {
      if (fx.effectKey === 'round-corners') {
        const r = Math.max(2, Number(fx.params.radius ?? 14));
        // Chaikin corner-cutting subdivision for clean smooth rounded corners
        copies = copies.map((copy) => {
          let pts = copy.points;
          const iters = r > 18 ? 2 : 1;
          for (let it = 0; it < iters; it++) {
            const next: VectorPoint[] = [];
            for (let i = 0; i < pts.length; i++) {
              const p0 = pts[i];
              const p1 = pts[(i + 1) % pts.length];
              next.push({ x: p0.x * 0.78 + p1.x * 0.22, y: p0.y * 0.78 + p1.y * 0.22 });
              next.push({ x: p0.x * 0.22 + p1.x * 0.78, y: p0.y * 0.22 + p1.y * 0.78 });
            }
            pts = next;
          }
          return { ...copy, points: pts };
        });
      } else if (fx.effectKey === 'scribble') {
        scribbleEnabled = true;
        scribbleSpacing = Math.max(3, Number(fx.params.spacing ?? 7));
      }
    }

    if (fx.category === 'ai-convert-shape') {
      const pad = Number(fx.params.padding ?? 12);
      const targetShape = String(fx.params.shape ?? 'rounded-rect');
      const nx = minX - pad;
      const ny = minY - pad;
      const nw = bw + pad * 2;
      const nh = bh + pad * 2;
      const converted: VectorShapeItem = {
        ...shape,
        kind: targetShape === 'ellipse' ? 'ellipse' : 'rect',
        x: nx,
        y: ny,
        width: nw,
        height: nh,
        points: [],
      };
      copies = [{ points: buildShapeOutlinePoints(converted), opacityMul: 1 }];
    }
  }

  const scribbleLines: { x1: number; y1: number; x2: number; y2: number }[] = [];
  if (scribbleEnabled) {
    for (let y = minY + 4; y < maxY - 4; y += scribbleSpacing) {
      const jitter = Math.sin(y * 0.37) * 5;
      scribbleLines.push({
        x1: minX + 4 + jitter,
        y1: y,
        x2: maxX - 4 - jitter,
        y2: y + Math.cos(y * 0.21) * 4,
      });
    }
  }

  return { copies, scribbleLines };
}

/**
 * Paper.js Pathfinder boolean operations on two VectorShapeItems
 */
export function runPathfinderOperation(
  shapeA: VectorShapeItem,
  shapeB: VectorShapeItem,
  op: 'unite' | 'subtract' | 'intersect' | 'exclude' | 'divide'
): VectorShapeItem | null {
  const scope = ensurePaperScope();
  if (!scope) {
    // Pure fallback bounding merge for non-DOM Node tests
    const minX = Math.min(shapeA.x, shapeB.x);
    const minY = Math.min(shapeA.y, shapeB.y);
    const maxX = Math.max(shapeA.x + shapeA.width, shapeB.x + shapeB.width);
    const maxY = Math.max(shapeA.y + shapeA.height, shapeB.y + shapeB.height);
    return {
      ...shapeA,
      id: `vec-pf-${Date.now()}`,
      kind: 'path',
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
      points: [
        { x: minX, y: minY },
        { x: maxX, y: minY },
        { x: maxX, y: maxY },
        { x: minX, y: maxY },
      ],
      closed: true,
    };
  }

  const toPaperPath = (s: VectorShapeItem): paper.Path => {
    const pts = buildShapeOutlinePoints(s);
    const p = new scope.Path();
    pts.forEach((pt) => p.add(new scope.Point(pt.x, pt.y)));
    p.closed = true;
    return p;
  };

  const pA = toPaperPath(shapeA);
  const pB = toPaperPath(shapeB);
  let res: paper.PathItem;

  try {
    if (op === 'unite') res = pA.unite(pB);
    else if (op === 'subtract') res = pA.subtract(pB);
    else if (op === 'intersect') res = pA.intersect(pB);
    else if (op === 'exclude') res = pA.exclude(pB);
    else res = pA.divide(pB);

    const outPts: VectorPoint[] = [];
    const extractPath = (item: paper.PathItem) => {
      if (item instanceof scope.Path) {
        item.segments.forEach((seg) => {
          outPts.push({ x: seg.point.x, y: seg.point.y });
        });
      } else if (item instanceof scope.CompoundPath && item.children.length > 0) {
        extractPath(item.children[0] as paper.PathItem);
      }
    };
    extractPath(res);

    pA.remove();
    pB.remove();
    res.remove();

    if (outPts.length < 3) return null;
    const xs = outPts.map((p) => p.x);
    const ys = outPts.map((p) => p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);

    return {
      ...shapeA,
      id: `vec-pf-${Date.now()}`,
      kind: 'path',
      points: outPts,
      closed: true,
      x: minX,
      y: minY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
    };
  } catch {
    pA.remove();
    pB.remove();
    return null;
  }
}

/**
 * Vector Image Trace: converts RGBA pixel data into editable vector shape regions
 * supporting B&W Lineart, High-Color Blocks, or StyleDNA-restricted color palette.
 */
export function traceBitmapToVectors(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  mode: 'bw-lineart' | 'high-color' | 'style-dna',
  stylePalette: string[] = ['#18181B', '#3B82F6', '#F59E0B', '#F4F4F5']
): VectorShapeItem[] {
  const cell = Math.max(8, Math.round(Math.min(width, height) / 28));
  const shapes: VectorShapeItem[] = [];
  const paletteRgb = stylePalette.map((h) => ({ hex: h, rgb: hexToRgb(h) }));

  for (let y = 0; y < height - cell; y += cell) {
    for (let x = 0; x < width - cell; x += cell) {
      const idx = ((y + Math.floor(cell / 2)) * width + (x + Math.floor(cell / 2))) * 4;
      const a = rgba[idx + 3];
      if (a < 40) continue;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      if (mode === 'bw-lineart') {
        if (lum > 140) continue;
        shapes.push({
          id: `trace-${x}-${y}`,
          kind: 'rect',
          x,
          y,
          width: cell,
          height: cell,
          rotation: 0,
          points: [
            { x, y },
            { x: x + cell, y },
            { x: x + cell, y: y + cell },
            { x, y: y + cell },
          ],
          closed: true,
          fill: '#18181B',
          stroke: 'none',
          strokeWidth: 0,
        });
      } else {
        let fillHex = rgbToHex({ r, g, b });
        if (mode === 'style-dna' && paletteRgb.length > 0) {
          let best = paletteRgb[0].hex;
          let bestD = Infinity;
          for (const p of paletteRgb) {
            const d = (r - p.rgb.r) ** 2 + (g - p.rgb.g) ** 2 + (b - p.rgb.b) ** 2;
            if (d < bestD) {
              bestD = d;
              best = p.hex;
            }
          }
          fillHex = best;
        } else {
          // Quantize into crisp high-color steps
          fillHex = rgbToHex({
            r: Math.round(r / 48) * 48,
            g: Math.round(g / 48) * 48,
            b: Math.round(b / 48) * 48,
          });
        }
        // Skip near-white background tiles
        if (lum > 246) continue;
        shapes.push({
          id: `trace-${x}-${y}`,
          kind: 'path',
          x,
          y,
          width: cell,
          height: cell,
          rotation: 0,
          points: [
            { x, y },
            { x: x + cell + 1, y },
            { x: x + cell + 1, y: y + cell + 1 },
            { x, y: y + cell + 1 },
          ],
          closed: true,
          fill: fillHex,
          stroke: 'none',
          strokeWidth: 0,
        });
      }
      if (shapes.length >= 260) return shapes;
    }
  }
  return shapes;
}

/**
 * CSP Vector Lineart: Erase to Intersection
 * Finds the stroke segment nearest (px, py) and removes only the dangling branch up to the nearest
 * intersection with any other lineart stroke!
 */
function segmentsIntersect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number
): boolean {
  const ccw = (p1x: number, p1y: number, p2x: number, p2y: number, p3x: number, p3y: number) =>
    (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return (
    ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
  );
}

export function eraseLineartToIntersection(
  strokes: VectorLineartStroke[],
  hitX: number,
  hitY: number,
  radius = 18
): VectorLineartStroke[] {
  let targetStrokeIdx = -1;
  let targetPointIdx = -1;
  let minDist = radius;

  for (let si = 0; si < strokes.length; si++) {
    const pts = strokes[si].points;
    for (let pi = 0; pi < pts.length; pi++) {
      const d = Math.hypot(pts[pi].x - hitX, pts[pi].y - hitY);
      if (d < minDist) {
        minDist = d;
        targetStrokeIdx = si;
        targetPointIdx = pi;
      }
    }
  }

  if (targetStrokeIdx === -1) return strokes;
  const stroke = strokes[targetStrokeIdx];
  const pts = stroke.points;
  if (pts.length <= 2) {
    return strokes.filter((_, i) => i !== targetStrokeIdx);
  }

  // Find intersection indices along target stroke against all other strokes
  const intersectionIndices = new Set<number>();
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    for (let oi = 0; oi < strokes.length; oi++) {
      if (oi === targetStrokeIdx) continue;
      const opts = strokes[oi].points;
      for (let j = 0; j < opts.length - 1; j++) {
        if (
          segmentsIntersect(a.x, a.y, b.x, b.y, opts[j].x, opts[j].y, opts[j + 1].x, opts[j + 1].y)
        ) {
          intersectionIndices.add(i);
          break;
        }
      }
    }
  }

  // Expand erase span from targetPointIdx left & right until hitting an intersection
  let leftCut = targetPointIdx;
  while (leftCut > 0 && !intersectionIndices.has(leftCut)) leftCut--;

  let rightCut = targetPointIdx;
  while (rightCut < pts.length - 1 && !intersectionIndices.has(rightCut)) rightCut++;

  const result: VectorLineartStroke[] = [];
  for (let si = 0; si < strokes.length; si++) {
    if (si !== targetStrokeIdx) {
      result.push(strokes[si]);
      continue;
    }
    const leftSeg = pts.slice(0, leftCut + 1);
    const rightSeg = pts.slice(rightCut);
    if (leftCut > 0 && leftSeg.length >= 2) {
      result.push({ ...stroke, id: `${stroke.id}-L`, points: leftSeg });
    }
    if (rightCut < pts.length - 1 && rightSeg.length >= 2) {
      result.push({ ...stroke, id: `${stroke.id}-R`, points: rightSeg });
    }
  }
  return result;
}

/** Smart Guides & Align/Distribute helper */
export function alignVectorShapes(
  shapes: VectorShapeItem[],
  mode: 'left' | 'center-h' | 'right' | 'top' | 'center-v' | 'bottom' | 'distribute-h' | 'distribute-v',
  canvasWidth: number,
  canvasHeight: number
): VectorShapeItem[] {
  if (shapes.length === 0) return shapes;
  const shiftShape = (s: VectorShapeItem, dx: number, dy: number): VectorShapeItem => ({
    ...s,
    x: s.x + dx,
    y: s.y + dy,
    points: s.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })),
  });

  if (mode === 'distribute-h' && shapes.length >= 3) {
    const sorted = [...shapes].sort((a, b) => a.x - b.x);
    const first = sorted[0].x;
    const last = sorted[sorted.length - 1].x;
    const step = (last - first) / (sorted.length - 1);
    return sorted.map((s, idx) => shiftShape(s, first + step * idx - s.x, 0));
  }
  if (mode === 'distribute-v' && shapes.length >= 3) {
    const sorted = [...shapes].sort((a, b) => a.y - b.y);
    const first = sorted[0].y;
    const last = sorted[sorted.length - 1].y;
    const step = (last - first) / (sorted.length - 1);
    return sorted.map((s, idx) => shiftShape(s, 0, first + step * idx - s.y));
  }

  return shapes.map((s) => {
    switch (mode) {
      case 'left':
        return shiftShape(s, 40 - s.x, 0);
      case 'center-h':
        return shiftShape(s, canvasWidth / 2 - s.width / 2 - s.x, 0);
      case 'right':
        return shiftShape(s, canvasWidth - 40 - s.width - s.x, 0);
      case 'top':
        return shiftShape(s, 0, 40 - s.y);
      case 'center-v':
        return shiftShape(s, 0, canvasHeight / 2 - s.height / 2 - s.y);
      case 'bottom':
        return shiftShape(s, 0, canvasHeight - 40 - s.height - s.y);
      default:
        return s;
    }
  });
}
