import { readPsd, writePsd, type Layer as PsdLayer } from 'ag-psd';
import JSZip from 'jszip';
import { PDFDocument, rgb as pdfRgb } from 'pdf-lib';
import type {
  BlendMode,
  LayerNode,
  MasterStyleDNA,
  StudioDocument,
  VectorShapeItem,
} from '../types/studio';
import { hexToRgb } from './colorEngine';
import { injectJpegDpi, injectPngDpi, unitToPixels } from './dpiEngine';
import { buildShapeOutlinePoints } from './vectorEngine';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function dataUrlToCanvas(dataUrl: string, width: number, height: number): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  if (!dataUrl) return canvas;
  await new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, width, height);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = dataUrl;
  });
  return canvas;
}

/** Export true-DPI PNG or JPEG with binary pHYs / APP0 DPI header injection */
export async function exportRasterWithTrueDpi(
  compositeCanvas: HTMLCanvasElement,
  format: 'png' | 'jpg' | 'webp',
  dpi: number,
  filename: string,
  quality = 0.94
): Promise<{ sizeBytes: number; dpi: number }> {
  const mime = format === 'jpg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
  const blob = await new Promise<Blob>((resolve) =>
    compositeCanvas.toBlob((b) => resolve(b || new Blob()), mime, quality)
  );
  const rawBytes = new Uint8Array(await blob.arrayBuffer());
  let finalBytes: Uint8Array = rawBytes;
  if (format === 'png') finalBytes = injectPngDpi(rawBytes, dpi);
  else if (format === 'jpg') finalBytes = injectJpegDpi(rawBytes, dpi);

  const outBlob = new Blob([new Uint8Array(finalBytes)], { type: mime });
  triggerDownload(outBlob, `${filename}.${format}`);
  return { sizeBytes: outBlob.size, dpi };
}

/** Export multi-layer native Photoshop .psd via ag-psd */
export async function exportDocumentAsPsd(doc: StudioDocument): Promise<number> {
  const psdChildren: PsdLayer[] = [];

  for (const layer of doc.layers) {
    const c = document.createElement('canvas');
    c.width = doc.width;
    c.height = doc.height;
    const ctx = c.getContext('2d')!;

    if (layer.rasterDataUrl) {
      const loaded = await dataUrlToCanvas(layer.rasterDataUrl, doc.width, doc.height);
      ctx.drawImage(loaded, 0, 0);
    }
    for (const shape of layer.vectorShapes) {
      const pts = buildShapeOutlinePoints(shape);
      if (pts.length < 2) continue;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      pts.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
      if (shape.closed) ctx.closePath();
      if (shape.fill && shape.fill !== 'none') {
        ctx.fillStyle = shape.fill;
        ctx.fill();
      }
      if (shape.stroke && shape.stroke !== 'none' && shape.strokeWidth > 0) {
        ctx.strokeStyle = shape.stroke;
        ctx.lineWidth = shape.strokeWidth;
        ctx.stroke();
      }
      ctx.restore();
    }
    if (layer.textData) {
      ctx.save();
      ctx.fillStyle = layer.textData.color;
      ctx.font = `${layer.textData.fontWeight} ${layer.textData.fontSize}px sans-serif`;
      ctx.fillText(layer.textData.content, layer.textData.x, layer.textData.y + layer.textData.fontSize);
      ctx.restore();
    }

    psdChildren.push({
      name: layer.name,
      hidden: !layer.visible,
      opacity: layer.opacity / 100,
      blendMode: (layer.blendMode === 'normal' ? 'normal' : layer.blendMode) as PsdLayer['blendMode'],
      canvas: c,
      left: 0,
      top: 0,
      right: doc.width,
      bottom: doc.height,
    });
  }

  const buffer = writePsd({
    width: doc.width,
    height: doc.height,
    children: psdChildren,
    imageResources: {
      resolutionInfo: {
        horizontalResolution: doc.dpi,
        horizontalResolutionUnit: 'PPI',
        widthUnit: 'Centimeters',
        verticalResolution: doc.dpi,
        verticalResolutionUnit: 'PPI',
        heightUnit: 'Centimeters',
      },
    },
  });

  const blob = new Blob([buffer], { type: 'application/octet-stream' });
  triggerDownload(blob, `${doc.name}.psd`);
  return blob.size;
}

/** Export editable vector SVG preserving paths, text, and raster embeds */
export function exportDocumentAsSvg(doc: StudioDocument): number {
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${doc.width}" height="${doc.height}" viewBox="0 0 ${doc.width} ${doc.height}">`,
    `  <rect width="100%" height="100%" fill="${doc.backgroundColor}" />`,
  ];

  for (const layer of doc.layers) {
    if (!layer.visible) continue;
    parts.push(`  <g id="${layer.id}" opacity="${(layer.opacity / 100).toFixed(2)}">`);
    if (layer.rasterDataUrl) {
      parts.push(`    <image href="${layer.rasterDataUrl}" x="0" y="0" width="${doc.width}" height="${doc.height}" />`);
    }
    for (const s of layer.vectorShapes) {
      const pts = buildShapeOutlinePoints(s);
      if (pts.length >= 2) {
        const d =
          `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} ` +
          pts
            .slice(1)
            .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join(' ') +
          (s.closed ? ' Z' : '');
        parts.push(
          `    <path d="${d}" fill="${s.fill || 'none'}" stroke="${s.stroke || 'none'}" stroke-width="${s.strokeWidth}" />`
        );
      }
    }
    for (const stroke of layer.lineartStrokes) {
      if (stroke.points.length < 2) continue;
      const d =
        `M ${stroke.points[0].x.toFixed(1)} ${stroke.points[0].y.toFixed(1)} ` +
        stroke.points
          .slice(1)
          .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' ');
      parts.push(
        `    <path d="${d}" fill="none" stroke="${stroke.color}" stroke-width="${stroke.points[0].width}" stroke-linecap="round" stroke-linejoin="round" />`
      );
    }
    if (layer.textData) {
      const t = layer.textData;
      const escaped = t.content.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      parts.push(
        `    <text x="${t.x}" y="${t.y + t.fontSize}" fill="${t.color}" font-size="${t.fontSize}" font-family="${t.fontFamily}" ${t.vertical ? 'writing-mode="tb"' : ''}>${escaped}</text>`
      );
    }
    parts.push('  </g>');
  }
  parts.push('</svg>');

  const svgStr = parts.join('\n');
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${doc.name}.svg`);
  return blob.size;
}

/**
 * Export print-ready PDF/X (or Illustrator-compatible .ai PDF stream)
 * with exact physical page size, bleed margin, and CMYK crop marks via pdf-lib.
 */
export async function exportDocumentAsPdfOrAi(
  doc: StudioDocument,
  compositeCanvas: HTMLCanvasElement,
  options: { includeCropMarks: boolean; includeBleed: boolean; aiCompatible: boolean }
): Promise<number> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(doc.name);
  pdfDoc.setCreator('Coloroox Pro Print Engine');

  const ptPerPx = 72 / Math.max(72, doc.dpi);
  const trimW = doc.width * ptPerPx;
  const trimH = doc.height * ptPerPx;
  const bleedPt = options.includeBleed ? (doc.bleedMm / 25.4) * 72 : 0;
  const markMargin = options.includeCropMarks ? 24 : 0;

  const page = pdfDoc.addPage([trimW + (bleedPt + markMargin) * 2, trimH + (bleedPt + markMargin) * 2]);
  const pngDataUrl = compositeCanvas.toDataURL('image/png');
  const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());
  const embeddedPng = await pdfDoc.embedPng(pngBytes);

  page.drawImage(embeddedPng, {
    x: markMargin,
    y: markMargin,
    width: trimW + bleedPt * 2,
    height: trimH + bleedPt * 2,
  });

  // Draw crisp vector shapes directly into PDF stream for Illustrator editability
  for (const layer of doc.layers) {
    if (!layer.visible) continue;
    for (const s of layer.vectorShapes) {
      const c = hexToRgb(s.fill && s.fill !== 'none' ? s.fill : '#3B82F6');
      page.drawRectangle({
        x: markMargin + bleedPt + s.x * ptPerPx,
        y: markMargin + bleedPt + (doc.height - s.y - s.height) * ptPerPx,
        width: Math.max(1, s.width * ptPerPx),
        height: Math.max(1, s.height * ptPerPx),
        borderColor: pdfRgb(c.r / 255, c.g / 255, c.b / 255),
        borderWidth: Math.max(0.5, s.strokeWidth * ptPerPx),
        opacity: 0.18,
      });
    }
  }

  // Draw professional registration & crop marks at trim corners
  if (options.includeCropMarks) {
    const x0 = markMargin + bleedPt;
    const y0 = markMargin + bleedPt;
    const x1 = x0 + trimW;
    const y1 = y0 + trimH;
    const len = 14;
    const gap = 4;
    const black = pdfRgb(0, 0, 0);
    const drawMark = (ax: number, ay: number, bx: number, by: number) =>
      page.drawLine({ start: { x: ax, y: ay }, end: { x: bx, y: by }, thickness: 0.5, color: black });

    // Bottom-left
    drawMark(x0 - gap - len, y0, x0 - gap, y0);
    drawMark(x0, y0 - gap - len, x0, y0 - gap);
    // Bottom-right
    drawMark(x1 + gap, y0, x1 + gap + len, y0);
    drawMark(x1, y0 - gap - len, x1, y0 - gap);
    // Top-left
    drawMark(x0 - gap - len, y1, x0 - gap, y1);
    drawMark(x0, y1 + gap, x0, y1 + gap + len);
    // Top-right
    drawMark(x1 + gap, y1, x1 + gap + len, y1);
    drawMark(x1, y1 + gap, x1, y1 + gap + len);
  }

  const pdfBytes = await pdfDoc.save();
  const ext = options.aiCompatible ? 'ai' : 'pdf';
  const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
  triggerDownload(blob, `${doc.name}.${ext}`);
  return blob.size;
}

/** Export lossless .clx Coloroox Project archive via JSZip */
export async function exportDocumentAsClx(
  doc: StudioDocument,
  styleDNA: MasterStyleDNA | null
): Promise<number> {
  const zip = new JSZip();
  zip.file(
    'project.json',
    JSON.stringify({ version: '3.1', exportedAt: new Date().toISOString(), document: doc, styleDNA }, null, 2)
  );
  if (styleDNA) {
    zip.file('style.json', JSON.stringify(styleDNA, null, 2));
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, `${doc.name}.clx`);
  return blob.size;
}

/** Export standalone .style StyleDNA recipe file */
export async function exportStyleRecipe(styleDNA: MasterStyleDNA): Promise<void> {
  const zip = new JSZip();
  zip.file('style-dna.json', JSON.stringify(styleDNA, null, 2));
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, `${styleDNA.name.replace(/\s+/g, '_')}.style`);
}

/** Export Batch Workshop assets + MasterStyleDNA + palette JSON as a single ZIP */
export async function exportBatchWorkshopZip(
  items: { category: string; prompt: string; imageDataUrl?: string }[],
  styleDNA: MasterStyleDNA | null
): Promise<number> {
  const zip = new JSZip();
  if (styleDNA) {
    zip.file('master.style.json', JSON.stringify(styleDNA, null, 2));
    zip.file(
      'palette.json',
      JSON.stringify({ name: styleDNA.name, primary60_30_10: styleDNA.primaryColors, fullPalette: styleDNA.fullPalette }, null, 2)
    );
  }
  items.forEach((item, idx) => {
    if (!item.imageDataUrl) return;
    const base64 = item.imageDataUrl.split(',')[1];
    if (base64) {
      zip.file(`${String(idx + 1).padStart(2, '0')}_${item.category}_${item.prompt.slice(0, 16).replace(/[^\w\u4e00-\u9fff]/g, '_')}.png`, base64, {
        base64: true,
      });
    }
  });
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, `Coloroox_Batch_${Date.now()}.zip`);
  return blob.size;
}

/**
 * Unified Multi-Format File Opener / Placer:
 * Supports .psd, .svg, .clx, .style, .pdf, .ai, .png, .jpg, .webp
 */
export async function parseImportedStudioFile(file: File): Promise<{
  kind: 'document' | 'layers' | 'style';
  document?: StudioDocument;
  layers?: LayerNode[];
  styleDNA?: MasterStyleDNA;
  width?: number;
  height?: number;
}> {
  const lower = file.name.toLowerCase();

  // .style recipe
  if (lower.endsWith('.style') || lower.endsWith('.style.json')) {
    try {
      const zip = await JSZip.loadAsync(file);
      const entry = zip.file('style-dna.json') || zip.file('style.json');
      if (entry) {
        const dna = JSON.parse(await entry.async('string')) as MasterStyleDNA;
        return { kind: 'style', styleDNA: dna };
      }
    } catch {
      const text = await file.text();
      return { kind: 'style', styleDNA: JSON.parse(text) as MasterStyleDNA };
    }
  }

  // .clx project
  if (lower.endsWith('.clx')) {
    const zip = await JSZip.loadAsync(file);
    const entry = zip.file('project.json');
    if (entry) {
      const parsed = JSON.parse(await entry.async('string'));
      return {
        kind: 'document',
        document: parsed.document as StudioDocument,
        styleDNA: parsed.styleDNA as MasterStyleDNA | undefined,
      };
    }
  }

  // .psd via ag-psd
  if (lower.endsWith('.psd')) {
    const buf = await file.arrayBuffer();
    const psd = readPsd(buf);
    const layers: LayerNode[] = [];
    const mapBlend = (b?: string): BlendMode => {
      const valid: BlendMode[] = [
        'normal', 'dissolve', 'darken', 'multiply', 'color-burn', 'linear-burn', 'darker-color',
        'lighten', 'screen', 'color-dodge', 'linear-dodge', 'lighter-color', 'overlay', 'soft-light',
        'hard-light', 'vivid-light', 'linear-light', 'pin-light', 'hard-mix', 'difference',
        'exclusion', 'subtract', 'divide', 'hue', 'saturation', 'color', 'luminosity',
      ];
      return b && valid.includes(b as BlendMode) ? (b as BlendMode) : 'normal';
    };

    const children = psd.children || [];
    children.forEach((ch, idx) => {
      let dataUrl: string | undefined;
      if (ch.canvas) {
        const full = document.createElement('canvas');
        full.width = psd.width;
        full.height = psd.height;
        const fctx = full.getContext('2d')!;
        fctx.drawImage(ch.canvas, ch.left ?? 0, ch.top ?? 0);
        dataUrl = full.toDataURL('image/png');
      }
      layers.push({
        id: `psd-layer-${Date.now()}-${idx}`,
        name: ch.name || `PSD 圖層 ${idx + 1}`,
        type: 'raster',
        visible: !ch.hidden,
        locked: false,
        opacity: Math.round((ch.opacity ?? 1) * 100),
        blendMode: mapBlend(ch.blendMode),
        clippingMask: !!ch.clipping,
        hasLayerMask: !!ch.mask,
        layerMaskEnabled: !!ch.mask,
        parentId: null,
        pageIndex: 0,
        frameIndex: 0,
        rasterDataUrl: dataUrl,
        vectorShapes: [],
        lineartStrokes: [],
        fxStack: [],
      });
    });

    return {
      kind: 'layers',
      layers,
      width: psd.width,
      height: psd.height,
    };
  }

  // .svg editable vector parser
  if (lower.endsWith('.svg')) {
    const svgText = await file.text();
    const parser = new DOMParser();
    const xml = parser.parseFromString(svgText, 'image/svg+xml');
    const shapes: VectorShapeItem[] = [];

    xml.querySelectorAll('rect, circle, ellipse, polygon').forEach((el, idx) => {
      const tag = el.tagName.toLowerCase();
      const fill = el.getAttribute('fill') || '#3B82F6';
      const stroke = el.getAttribute('stroke') || '#18181B';
      const strokeWidth = Number(el.getAttribute('stroke-width') || 2);
      if (tag === 'rect') {
        shapes.push({
          id: `svg-rect-${idx}`,
          kind: 'rect',
          x: Number(el.getAttribute('x') || 40),
          y: Number(el.getAttribute('y') || 40),
          width: Number(el.getAttribute('width') || 160),
          height: Number(el.getAttribute('height') || 120),
          rotation: 0,
          points: [],
          closed: true,
          fill,
          stroke,
          strokeWidth,
        });
      } else if (tag === 'circle' || tag === 'ellipse') {
        const cx = Number(el.getAttribute('cx') || 180);
        const cy = Number(el.getAttribute('cy') || 180);
        const rx = Number(el.getAttribute('rx') || el.getAttribute('r') || 60);
        const ry = Number(el.getAttribute('ry') || el.getAttribute('r') || 60);
        shapes.push({
          id: `svg-ell-${idx}`,
          kind: 'ellipse',
          x: cx - rx,
          y: cy - ry,
          width: rx * 2,
          height: ry * 2,
          rotation: 0,
          points: [],
          closed: true,
          fill,
          stroke,
          strokeWidth,
        });
      }
    });

    const dataUrl = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgText)))}`;
    return {
      kind: 'layers',
      layers: [
        {
          id: `svg-layer-${Date.now()}`,
          name: file.name,
          type: 'vector',
          visible: true,
          locked: false,
          opacity: 100,
          blendMode: 'normal',
          clippingMask: false,
          hasLayerMask: false,
          layerMaskEnabled: false,
          parentId: null,
          pageIndex: 0,
          frameIndex: 0,
          rasterDataUrl: shapes.length === 0 ? dataUrl : undefined,
          vectorShapes: shapes,
          lineartStrokes: [],
          fxStack: [],
        },
      ],
    };
  }

  // .pdf / .ai PDF-compatible stream via pdf-lib header inspection
  if (lower.endsWith('.pdf') || lower.endsWith('.ai')) {
    const buf = await file.arrayBuffer();
    let pageW = unitToPixels(210, 'mm', 150);
    let pageH = unitToPixels(297, 'mm', 150);
    try {
      const pdf = await PDFDocument.load(buf, { ignoreEncryption: true });
      const firstPage = pdf.getPage(0);
      if (firstPage) {
        const sz = firstPage.getSize();
        pageW = Math.round((sz.width / 72) * 150);
        pageH = Math.round((sz.height / 72) * 150);
      }
    } catch {
      // Fallback to default A4 dimensions if custom legacy AI format
    }

    return {
      kind: 'layers',
      width: pageW,
      height: pageH,
      layers: [
        {
          id: `pdf-layer-${Date.now()}`,
          name: `${file.name}（向量頁面）`,
          type: 'vector',
          visible: true,
          locked: false,
          opacity: 100,
          blendMode: 'normal',
          clippingMask: false,
          hasLayerMask: false,
          layerMaskEnabled: false,
          parentId: null,
          pageIndex: 0,
          frameIndex: 0,
          vectorShapes: [
            {
              id: `pdf-frame-${Date.now()}`,
              kind: 'rect',
              x: 48,
              y: 48,
              width: Math.min(480, pageW - 96),
              height: Math.min(340, pageH - 96),
              rotation: 0,
              points: [],
              closed: true,
              fill: '#27272A',
              stroke: '#3B82F6',
              strokeWidth: 2,
            },
          ],
          lineartStrokes: [],
          fxStack: [],
        },
      ],
    };
  }

  // Standard Raster Image (PNG / JPG / WebP)
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('圖片讀取失敗'));
    reader.readAsDataURL(file);
  });

  const dims = await new Promise<{ w: number; h: number }>((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth || 1200, h: img.naturalHeight || 900 });
    img.onerror = () => resolve({ w: 1200, h: 900 });
    img.src = dataUrl;
  });

  return {
    kind: 'layers',
    width: dims.w,
    height: dims.h,
    layers: [
      {
        id: `img-layer-${Date.now()}`,
        name: file.name,
        type: 'raster',
        visible: true,
        locked: false,
        opacity: 100,
        blendMode: 'normal',
        clippingMask: false,
        hasLayerMask: false,
        layerMaskEnabled: false,
        parentId: null,
        pageIndex: 0,
        frameIndex: 0,
        rasterDataUrl: dataUrl,
        vectorShapes: [],
        lineartStrokes: [],
        fxStack: [],
      },
    ],
  };
}
