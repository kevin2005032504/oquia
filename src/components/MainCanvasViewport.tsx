import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Lock, Pipette, RotateCcw } from 'lucide-react';
import { BLEND_MODES, type LayerNode, type VectorShapeItem } from '../types/studio';
import { useStudioStore } from '../store/useStudioStore';
import { getColorProofCssFilter, rgbToHex } from '../core/colorEngine';
import {
  applySmartRulerSnap,
  stabilizeStrokePoint,
  stampBrushDab,
} from '../core/brushEngine';
import {
  computeMagicWandMask,
  extractSelectionBoundarySegments,
  fillMaskWithColor,
} from '../core/selectionEngine';
import {
  applyCameraRawToPixels,
  applyFXItemToCanvas,
  getSharedFXPipeline,
} from '../core/fxPipeline';
import {
  eraseLineartToIntersection,
  evaluateVectorFXStack,
  runPathfinderOperation,
} from '../core/vectorEngine';
import { render3DVectorMaterialOffscreen } from '../core/threeEngine';
import {
  getLiveSelectionMask,
  registerCompositeCanvas,
  setLiveSelectionMask,
  subscribeSelectionMask,
} from '../core/canvasBridge';
import {
  getViewportGesturePermissions,
  getViewportLockLabel,
  shouldAllowPointerDraw,
} from '../core/viewportLock';

const threeDCache = new Map<string, HTMLImageElement>();
const rasterImgCache = new Map<string, HTMLImageElement>();

function getCachedImage(dataUrl: string, onLoad: () => void): HTMLImageElement | null {
  if (!dataUrl) return null;
  const existing = rasterImgCache.get(dataUrl);
  if (existing && existing.complete) return existing;
  if (!existing) {
    const img = new Image();
    img.onload = onLoad;
    img.src = dataUrl;
    rasterImgCache.set(dataUrl, img);
  }
  return null;
}

export const MainCanvasViewport: React.FC = () => {
  const documents = useStudioStore((s) => s.documents);
  const activeDocId = useStudioStore((s) => s.activeDocId);
  const activeTool = useStudioStore((s) => s.activeTool);
  const viewport = useStudioStore((s) => s.viewport);
  const setViewport = useStudioStore((s) => s.setViewport);
  const resetViewportTransform = useStudioStore((s) => s.resetViewportTransform);
  const foregroundColor = useStudioStore((s) => s.foregroundColor);
  const setForegroundColor = useStudioStore((s) => s.setForegroundColor);
  const pigmentMixMode = useStudioStore((s) => s.pigmentMixMode);
  const colorProofMode = useStudioStore((s) => s.colorProofMode);
  const brush = useStudioStore((s) => s.brush);
  const updateBrush = useStudioStore((s) => s.updateBrush);
  const selection = useStudioStore((s) => s.selection);
  const updateSelection = useStudioStore((s) => s.updateSelection);
  const masterStyleDNA = useStudioStore((s) => s.masterStyleDNA);
  const updateLayerRaster = useStudioStore((s) => s.updateLayerRaster);
  const addVectorShapeToActiveLayer = useStudioStore((s) => s.addVectorShapeToActiveLayer);
  const replaceVectorShapesOnLayer = useStudioStore((s) => s.replaceVectorShapesOnLayer);
  const addLineartStrokeToActiveLayer = useStudioStore((s) => s.addLineartStrokeToActiveLayer);
  const replaceLineartStrokesOnLayer = useStudioStore((s) => s.replaceLineartStrokesOnLayer);
  const addLayer = useStudioStore((s) => s.addLayer);
  const addTimelapseFrame = useStudioStore((s) => s.addTimelapseFrame);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const showToast = useStudioStore((s) => s.showToast);

  const doc = documents.find((d) => d.id === activeDocId) || documents[0];
  const activeLayer = doc.layers.find((l) => l.id === doc.activeLayerId) || doc.layers[0];

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const scratchLayerCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [renderTick, setRenderTick] = useState(0);
  const [fitScale, setFitScale] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const recompute = () => {
      const availW = Math.max(120, el.clientWidth - 44);
      const availH = Math.max(120, el.clientHeight - 44);
      const next = Math.min(1, availW / Math.max(1, doc.width), availH / Math.max(1, doc.height));
      setFitScale(Number(Math.max(0.15, next).toFixed(4)));
    };
    recompute();
    const ro = new ResizeObserver(recompute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [doc.width, doc.height]);

  const effectiveScale = fitScale * viewport.zoom;
  const [spaceDown, setSpaceDown] = useState(false);

  // Pointer & multi-touch gesture refs
  const isDrawingRef = useRef(false);
  const isPanningRef = useRef(false);
  const panOriginRef = useRef({ x: 0, y: 0, panX: 0, panY: 0, rotation: 0 });
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const startPtRef = useRef<{ x: number; y: number } | null>(null);
  const liveLineartPtsRef = useRef<{ x: number; y: number; width: number; pressure: number }[]>([]);
  const activeTouchesRef = useRef<Map<number, { x: number; y: number; t: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; angle: number; zoom: number; rot: number; maxPointers: number; moved: boolean } | null>(null);

  // Initialize shared FX pipeline once
  useEffect(() => {
    getSharedFXPipeline();
  }, []);

  // Register composite canvas with bridge
  useEffect(() => {
    registerCompositeCanvas(canvasRef.current);
    return () => registerCompositeCanvas(null);
  }, []);

  // Re-render when selection mask changes
  useEffect(() => {
    return subscribeSelectionMask(() => setRenderTick((t) => t + 1));
  }, []);

  // Spacebar pan key tracker
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        setSpaceDown(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceDown(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Render a single layer onto a temporary canvas, applying its non-destructive FX stack
  const renderLayerToSurface = useCallback(
    (layer: LayerNode, targetCtx: CanvasRenderingContext2D, alphaOverride?: number) => {
      const w = doc.width;
      const h = doc.height;
      const layerCanvas = document.createElement('canvas');
      layerCanvas.width = w;
      layerCanvas.height = h;
      const lctx = layerCanvas.getContext('2d')!;

      // 1. Raster pixels
      if (layer.rasterDataUrl) {
        const img = getCachedImage(layer.rasterDataUrl, () => setRenderTick((t) => t + 1));
        if (img) lctx.drawImage(img, 0, 0, w, h);
      }

      // 2. Vector shapes evaluated through non-destructive AI FX (15 Warps, Distort/Transform, Offset, Round Corners, Scribble, 3D)
      const ai3dFx = layer.fxStack.find((f) => f.enabled && f.category === 'ai-3d');
      if (ai3dFx) {
        const cacheKey = JSON.stringify(ai3dFx.params);
        let img3d = threeDCache.get(cacheKey);
        if (!img3d) {
          const url = render3DVectorMaterialOffscreen({
            mode: (ai3dFx.params.mode as 'extrude' | 'revolve' | 'inflate' | 'rotate') || 'extrude',
            material: (ai3dFx.params.material as 'metal' | 'ceramic' | 'glass' | 'paper' | 'clay' | 'custom') || 'metal',
            color: String(ai3dFx.params.color || '#3B82F6'),
            depth: Number(ai3dFx.params.depth ?? 35),
            bevel: Number(ai3dFx.params.bevel ?? 18),
            rotX: Number(ai3dFx.params.rotX ?? 20),
            rotY: Number(ai3dFx.params.rotY ?? 32),
            lightAngle: Number(ai3dFx.params.lightAngle ?? 45),
            ambientIntensity: Number(ai3dFx.params.ambient ?? 0.6),
            size: 320,
          });
          if (url) {
            img3d = new Image();
            img3d.onload = () => setRenderTick((t) => t + 1);
            img3d.src = url;
            threeDCache.set(cacheKey, img3d);
          }
        }
        if (img3d && img3d.complete) {
          lctx.drawImage(img3d, w * 0.5 - 170, h * 0.5 - 170, 340, 340);
        }
      }

      for (const shape of layer.vectorShapes) {
        const evaluated = evaluateVectorFXStack(shape, layer.fxStack);
        for (const copy of evaluated.copies) {
          const pts = copy.points;
          if (pts.length < 2) continue;
          lctx.save();
          lctx.globalAlpha = copy.opacityMul;
          lctx.beginPath();
          lctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) {
            lctx.lineTo(pts[i].x, pts[i].y);
          }
          if (shape.closed) lctx.closePath();

          if (shape.fillGradient && shape.fillGradient.stops.length >= 2) {
            const g =
              shape.fillGradient.type === 'radial'
                ? lctx.createRadialGradient(
                    shape.x + shape.width / 2,
                    shape.y + shape.height / 2,
                    8,
                    shape.x + shape.width / 2,
                    shape.y + shape.height / 2,
                    Math.max(shape.width, shape.height) * 0.65
                  )
                : lctx.createLinearGradient(shape.x, shape.y, shape.x + shape.width, shape.y + shape.height);
            shape.fillGradient.stops.forEach((st) => g.addColorStop(st.offset, st.color));
            lctx.fillStyle = g;
            lctx.fill();
          } else if (shape.fill && shape.fill !== 'none') {
            lctx.fillStyle = shape.fill;
            lctx.fill();
          }

          if (shape.stroke && shape.stroke !== 'none' && shape.strokeWidth > 0) {
            lctx.strokeStyle = shape.stroke;
            lctx.lineWidth = shape.strokeWidth;
            lctx.stroke();
          }

          // Speech bubble tail
          if (shape.kind === 'speech-bubble') {
            lctx.fillStyle = shape.fill || '#FFFFFF';
            lctx.beginPath();
            lctx.moveTo(shape.x + shape.width * 0.35, shape.y + shape.height - 2);
            lctx.lineTo(shape.x + shape.width * 0.22, shape.y + shape.height + 28);
            lctx.lineTo(shape.x + shape.width * 0.48, shape.y + shape.height - 2);
            lctx.closePath();
            lctx.fill();
          }
          lctx.restore();
        }

        // Scribble hand-drawn hatch lines
        if (evaluated.scribbleLines.length > 0) {
          lctx.save();
          lctx.strokeStyle = shape.fill !== 'none' ? shape.fill : shape.stroke;
          lctx.lineWidth = 1.5;
          evaluated.scribbleLines.forEach((ln) => {
            lctx.beginPath();
            lctx.moveTo(ln.x1, ln.y1);
            lctx.lineTo(ln.x2, ln.y2);
            lctx.stroke();
          });
          lctx.restore();
        }
      }

      // 3. CSP Vector Lineart variable-width strokes
      for (const stroke of layer.lineartStrokes) {
        if (stroke.points.length < 2) continue;
        lctx.save();
        lctx.strokeStyle = stroke.color;
        lctx.globalAlpha = stroke.opacity;
        lctx.lineCap = 'round';
        lctx.lineJoin = 'round';
        for (let i = 0; i < stroke.points.length - 1; i++) {
          const p0 = stroke.points[i];
          const p1 = stroke.points[i + 1];
          lctx.lineWidth = Math.max(1, p0.width);
          lctx.beginPath();
          lctx.moveTo(p0.x, p0.y);
          lctx.lineTo(p1.x, p1.y);
          lctx.stroke();
        }
        lctx.restore();
      }

      // 4. Typography (Horizontal + Vertical Chinese + Ruby Annotations)
      if (layer.type === 'text' && layer.textData) {
        const t = layer.textData;
        lctx.save();
        lctx.fillStyle = t.color;
        lctx.font = `${t.fontWeight} ${t.fontSize}px ${t.fontFamily}`;
        lctx.textBaseline = 'top';

        if (t.vertical) {
          const chars = Array.from(t.content);
          let colX = t.x + t.width - t.fontSize;
          let rowY = t.y;
          for (let i = 0; i < chars.length; i++) {
            const ch = chars[i];
            lctx.fillText(ch, colX, rowY);
            // Render Ruby Zhuyin annotation to the right of matching character
            const rubyMatch = t.rubyAnnotations.find((r) => r.base.includes(ch));
            if (rubyMatch) {
              lctx.save();
              lctx.font = `500 ${Math.max(10, Math.round(t.fontSize * 0.34))}px ${t.fontFamily}`;
              lctx.fillStyle = '#A1A1AA';
              lctx.fillText(rubyMatch.ruby.slice(0, 3), colX + t.fontSize * 0.92, rowY + 2);
              lctx.restore();
            }
            rowY += t.fontSize * 1.15;
            if (rowY > t.y + t.height - t.fontSize) {
              rowY = t.y;
              colX -= t.fontSize * t.lineHeight;
            }
          }
        } else {
          lctx.fillText(t.content, t.x, t.y + 18);
          // Horizontal Ruby annotations above matched terms
          t.rubyAnnotations.forEach((r) => {
            const pos = t.content.indexOf(r.base);
            if (pos >= 0) {
              const rx = t.x + pos * t.fontSize * 0.98;
              lctx.save();
              lctx.font = `500 ${Math.max(10, Math.round(t.fontSize * 0.3))}px ${t.fontFamily}`;
              lctx.fillStyle = '#A1A1AA';
              lctx.fillText(r.ruby, rx, t.y - 4);
              lctx.restore();
            }
          });
        }
        lctx.restore();
      }

      // 5. Apply layer's non-destructive PS Layer Styles, Filter Gallery, Standard & Neural FX Stack
      for (const fx of layer.fxStack) {
        if (!fx.enabled) continue;
        if (
          fx.category === 'ps-layer-style' ||
          fx.category === 'ps-filter-gallery' ||
          fx.category === 'ps-standard-filter' ||
          fx.category === 'ps-neural'
        ) {
          applyFXItemToCanvas(lctx, w, h, fx, masterStyleDNA?.fullPalette);
        }
      }

      // Composite layer onto main canvas with exact Blend Mode & Opacity
      const blendDef = BLEND_MODES.find((b) => b.value === layer.blendMode);
      targetCtx.save();
      targetCtx.globalAlpha =
        alphaOverride !== undefined ? alphaOverride : (layer.opacity / 100);
      targetCtx.globalCompositeOperation = blendDef ? blendDef.canvasOp : 'source-over';
      if (layer.clippingMask) {
        targetCtx.globalCompositeOperation = 'source-atop';
      }
      targetCtx.drawImage(layerCanvas, 0, 0);
      targetCtx.restore();
    },
    [doc.width, doc.height, masterStyleDNA]
  );

  // Full Composite Render Pass
  useEffect(() => {
    const canvas = canvasRef.current;
    const overlay = overlayCanvasRef.current;
    if (!canvas || !overlay) return;
    canvas.width = doc.width;
    canvas.height = doc.height;
    overlay.width = doc.width;
    overlay.height = doc.height;

    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.clearRect(0, 0, doc.width, doc.height);
    ctx.fillStyle = doc.backgroundColor;
    ctx.fillRect(0, 0, doc.width, doc.height);

    // Animation Onion Skinning: render previous frame in soft blue & next frame in soft coral
    if (doc.onionSkinEnabled && doc.framesCount > 1) {
      const prevLayers = doc.layers.filter(
        (l) => l.visible && l.pageIndex === doc.activePageIndex && l.frameIndex === doc.activeFrameIndex - 1
      );
      prevLayers.forEach((l) => renderLayerToSurface(l, ctx, 0.22));
    }

    // Active frame & page layers
    const visibleLayers = doc.layers.filter(
      (l) =>
        l.visible &&
        l.pageIndex === doc.activePageIndex &&
        (l.frameIndex === doc.activeFrameIndex || l.frameIndex === 0 && doc.activeFrameIndex === 0)
    );

    for (const layer of visibleLayers) {
      if (layer.type === 'adjustment' && layer.adjustments) {
        const imgData = ctx.getImageData(0, 0, doc.width, doc.height);
        applyCameraRawToPixels(imgData.data, doc.width, doc.height, layer.adjustments);
        ctx.putImageData(imgData, 0, 0);
      } else {
        renderLayerToSurface(layer, ctx);
      }
    }

    // Publishing Master Page Header/Footer & Auto Page Number overlay
    if (doc.pages[doc.activePageIndex]?.masterApplied && viewport.showBleed) {
      ctx.save();
      ctx.fillStyle = 'rgba(244,244,245,0.55)';
      ctx.font = '500 12px Plus Jakarta Sans, Noto Sans TC, sans-serif';
      ctx.fillText(doc.masterHeader, 28, 22);
      ctx.fillText(doc.masterFooter, 28, doc.height - 14);
      if (doc.autoPageNumbers) {
        ctx.fillText(`第 ${doc.activePageIndex + 1} 頁`, doc.width - 68, doc.height - 14);
      }
      ctx.restore();
    }

    // --- Overlay Canvas (Bleed, Smart Rulers, Marching Ants, Vector Node Handles) ---
    const octx = overlay.getContext('2d')!;
    octx.clearRect(0, 0, doc.width, doc.height);

    if (viewport.showGrid) {
      octx.save();
      octx.strokeStyle = 'rgba(255,255,255,0.08)';
      octx.lineWidth = 1;
      for (let x = 0; x <= doc.width; x += 40) {
        octx.beginPath(); octx.moveTo(x, 0); octx.lineTo(x, doc.height); octx.stroke();
      }
      for (let y = 0; y <= doc.height; y += 40) {
        octx.beginPath(); octx.moveTo(0, y); octx.lineTo(doc.width, y); octx.stroke();
      }
      octx.restore();
    }

    if (viewport.showBleed) {
      const bleedPx = Math.max(8, Math.round((doc.bleedMm / 25.4) * 72));
      const safePx = Math.max(18, Math.round((doc.safeMarginMm / 25.4) * 72));
      octx.save();
      octx.strokeStyle = '#EF4444';
      octx.setLineDash([6, 4]);
      octx.lineWidth = 1.2;
      octx.strokeRect(bleedPx, bleedPx, doc.width - bleedPx * 2, doc.height - bleedPx * 2);
      octx.strokeStyle = '#38BDF8';
      octx.strokeRect(safePx, safePx, doc.width - safePx * 2, doc.height - safePx * 2);
      if (doc.facingSpreads) {
        octx.strokeStyle = '#F59E0B';
        octx.beginPath();
        octx.moveTo(doc.width / 2, 0);
        octx.lineTo(doc.width / 2, doc.height);
        octx.stroke();
      }
      octx.restore();
    }

    // Smart Rulers Overlay (Perspective 1/2/3pt, Symmetry, Fisheye)
    if (viewport.rulerMode !== 'none') {
      octx.save();
      octx.strokeStyle = 'rgba(96,165,250,0.55)';
      octx.lineWidth = 1;
      octx.setLineDash([5, 5]);
      const cx = doc.width / 2;
      const cy = doc.height / 2;

      if (viewport.rulerMode === 'symmetry-vertical') {
        octx.beginPath(); octx.moveTo(cx, 0); octx.lineTo(cx, doc.height); octx.stroke();
      } else if (viewport.rulerMode === 'symmetry-radial') {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          octx.beginPath();
          octx.moveTo(cx, cy);
          octx.lineTo(cx + Math.cos(a) * doc.width, cy + Math.sin(a) * doc.height);
          octx.stroke();
        }
      } else if (viewport.rulerMode === 'fisheye') {
        for (let r = 80; r < Math.max(doc.width, doc.height) * 0.6; r += 85) {
          octx.beginPath(); octx.arc(cx, cy, r, 0, Math.PI * 2); octx.stroke();
        }
      } else {
        const vps =
          viewport.rulerMode === 'perspective-1pt'
            ? [{ x: cx, y: doc.height * 0.42 }]
            : viewport.rulerMode === 'perspective-2pt'
              ? [{ x: doc.width * 0.08, y: doc.height * 0.45 }, { x: doc.width * 0.92, y: doc.height * 0.45 }]
              : [{ x: doc.width * 0.08, y: doc.height * 0.42 }, { x: doc.width * 0.92, y: doc.height * 0.42 }, { x: cx, y: doc.height * 0.96 }];
        vps.forEach((vp) => {
          octx.fillStyle = '#38BDF8';
          octx.beginPath(); octx.arc(vp.x, vp.y, 5, 0, Math.PI * 2); octx.fill();
          for (let a = 0; a < 12; a++) {
            const rad = (a / 12) * Math.PI * 2;
            octx.beginPath();
            octx.moveTo(vp.x, vp.y);
            octx.lineTo(vp.x + Math.cos(rad) * doc.width * 1.4, vp.y + Math.sin(rad) * doc.height * 1.4);
            octx.stroke();
          }
        });
      }
      octx.restore();
    }

    // Marching Ants Selection Overlay
    const liveMask = getLiveSelectionMask();
    if (selection.active && liveMask.mask && liveMask.width === doc.width && liveMask.height === doc.height) {
      const edges = extractSelectionBoundarySegments(liveMask.mask, doc.width, doc.height, 2);
      octx.save();
      octx.fillStyle = '#FFFFFF';
      for (let i = 0; i < edges.length; i++) {
        octx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#18181B';
        octx.fillRect(edges[i].x, edges[i].y, 2, 2);
      }
      octx.restore();
    }

    // Direct Select Node Handles
    if (activeTool === 'direct-select' && activeLayer.vectorShapes.length > 0) {
      octx.save();
      octx.fillStyle = '#38BDF8';
      octx.strokeStyle = '#FFFFFF';
      octx.lineWidth = 1.2;
      activeLayer.vectorShapes.forEach((s) => {
        const pts = s.points.length > 0 ? s.points : [{ x: s.x, y: s.y }, { x: s.x + s.width, y: s.y }, { x: s.x + s.width, y: s.y + s.height }, { x: s.x, y: s.y + s.height }];
        pts.forEach((p) => {
          octx.beginPath();
          octx.rect(p.x - 3.5, p.y - 3.5, 7, 7);
          octx.fill();
          octx.stroke();
        });
      });
      octx.restore();
    }
  }, [doc, viewport, selection.active, activeTool, activeLayer, renderLayerToSurface, renderTick]);

  // Convert screen client coordinates to exact canvas document coordinates (accounting for zoom & rotation)
  const screenToCanvasPoint = (clientX: number, clientY: number): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (clientX - cx) / Math.max(0.05, effectiveScale);
    const dy = (clientY - cy) / Math.max(0.05, effectiveScale);
    const rad = (-viewport.rotation * Math.PI) / 180;
    const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
    return { x: rx + doc.width / 2, y: ry + doc.height / 2 };
  };

  // Prepare an editable raster scratch canvas for the active layer
  const prepareScratchRaster = () => {
    const sc = document.createElement('canvas');
    sc.width = doc.width;
    sc.height = doc.height;
    const sctx = sc.getContext('2d', { willReadFrequently: true })!;
    if (activeLayer.rasterDataUrl) {
      const img = rasterImgCache.get(activeLayer.rasterDataUrl);
      if (img && img.complete) sctx.drawImage(img, 0, 0, doc.width, doc.height);
    }
    scratchLayerCanvasRef.current = sc;
    return sc;
  };

  // Wheel Zoom (strictly blocked under lock-all!)
  const handleWheel = (e: React.WheelEvent) => {
    const perms = getViewportGesturePermissions(viewport.viewportLock);
    if (!perms.allowZoom) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    const nextZoom = Math.max(0.15, Math.min(6, Number((viewport.zoom * factor).toFixed(3))));
    setViewport({ zoom: nextZoom });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);

    // Multi-touch gesture tracking (2-finger tap Undo, 3-finger tap Redo, pinch zoom & rotate)
    if (e.pointerType === 'touch') {
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY, t: Date.now() });
      const count = activeTouchesRef.current.size;
      if (count >= 2) {
        isDrawingRef.current = false;
        const pts = Array.from(activeTouchesRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const angle = (Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI;
        pinchStartRef.current = {
          dist: Math.max(1, dist),
          angle,
          zoom: viewport.zoom,
          rot: viewport.rotation,
          maxPointers: Math.max(pinchStartRef.current?.maxPointers || 0, count),
          moved: false,
        };
        return;
      }
    }

    const perms = getViewportGesturePermissions(viewport.viewportLock);

    // Hand / Spacebar Pan / Rotate Canvas tool
    if (activeTool === 'hand' || spaceDown || e.button === 1) {
      if (!perms.allowPan) return;
      isPanningRef.current = true;
      panOriginRef.current = { x: e.clientX, y: e.clientY, panX: viewport.panX, panY: viewport.panY, rotation: viewport.rotation };
      return;
    }

    if (activeTool === 'rotate-canvas') {
      if (!perms.allowRotate) return;
      isPanningRef.current = true;
      panOriginRef.current = { x: e.clientX, y: e.clientY, panX: viewport.panX, panY: viewport.panY, rotation: viewport.rotation };
      return;
    }

    if (activeTool === 'zoom') {
      if (!perms.allowZoom) return;
      const next = e.altKey ? viewport.zoom * 0.8 : viewport.zoom * 1.25;
      setViewport({ zoom: Math.max(0.15, Math.min(6, Number(next.toFixed(2)))) });
      return;
    }

    // Stylus-Only Palm Rejection guard
    if (!shouldAllowPointerDraw(e.pointerType, viewport.stylusOnly)) {
      return;
    }

    const pt = screenToCanvasPoint(e.clientX, e.clientY);
    startPtRef.current = pt;
    lastPtRef.current = pt;

    // Eyedropper (I)
    if (activeTool === 'eyedropper') {
      const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        const px = ctx.getImageData(
          Math.max(0, Math.min(doc.width - 1, Math.round(pt.x))),
          Math.max(0, Math.min(doc.height - 1, Math.round(pt.y))),
          1,
          1
        ).data;
        const hex = rgbToHex({ r: px[0], g: px[1], b: px[2] });
        setForegroundColor(hex);
        showToast(`已吸取顏色 ${hex}`);
      }
      return;
    }

    // Magic Wand (W) — Non-recursive Scanline/BFS on Uint32Array
    if (activeTool === 'magic-wand') {
      const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      const img = ctx.getImageData(0, 0, doc.width, doc.height);
      const prev = getLiveSelectionMask();
      const res = computeMagicWandMask(img.data, doc.width, doc.height, pt.x, pt.y, {
        tolerance: selection.tolerance,
        contiguous: selection.contiguous,
        gapClosing: brush.gapClosing,
        feather: selection.feather,
        existingMask: prev.mask,
        mode: selection.mode,
      });
      setLiveSelectionMask(res.mask, doc.width, doc.height);
      updateSelection({
        active: res.pixelCount > 0,
        bounds: res.bounds,
        pixelCount: res.pixelCount,
      });
      showToast(`魔術棒選取 ${res.pixelCount.toLocaleString()} 像素（點擊上方「填入目前色票」上色）`);
      return;
    }

    // Paint Bucket (G) with Gap Closing
    if (activeTool === 'paint-bucket') {
      const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      const img = ctx.getImageData(0, 0, doc.width, doc.height);
      const res = computeMagicWandMask(img.data, doc.width, doc.height, pt.x, pt.y, {
        tolerance: selection.tolerance,
        contiguous: selection.contiguous,
        gapClosing: brush.gapClosing,
      });
      const sc = prepareScratchRaster();
      const sctx = sc.getContext('2d', { willReadFrequently: true })!;
      const layerImg = sctx.getImageData(0, 0, doc.width, doc.height);
      fillMaskWithColor(layerImg.data, res.mask, foregroundColor, brush.opacity / 100);
      sctx.putImageData(layerImg, 0, 0);
      if (activeLayer.type === 'raster') {
        updateLayerRaster(activeLayer.id, sc.toDataURL('image/png'), `油漆桶填色 ${foregroundColor}`);
      } else {
        addLayer('raster', `填色層 (${foregroundColor})`, sc.toDataURL('image/png'));
      }
      return;
    }

    // Erase to Intersection on Vector Lineart layer
    if (activeTool === 'eraser-intersection') {
      const lineLayer =
        activeLayer.type === 'vector-lineart'
          ? activeLayer
          : doc.layers.find((l) => l.type === 'vector-lineart');
      if (lineLayer) {
        const trimmed = eraseLineartToIntersection(lineLayer.lineartStrokes, pt.x, pt.y, brush.size + 10);
        replaceLineartStrokesOnLayer(lineLayer.id, trimmed);
        showToast('已執行向量線稿「擦除至交點」');
      }
      return;
    }

    // Text creation click
    if (activeTool === 'text' || activeTool === 'text-vertical') {
      addLayer('text', activeTool === 'text-vertical' ? '直排中文文字層' : '橫排文字層');
      return;
    }

    // Shape Builder quick merge on drag/click
    if (activeTool === 'shape-builder') {
      const vecLayer = doc.layers.find((l) => l.vectorShapes.length >= 2);
      if (vecLayer) {
        const op = e.altKey ? 'subtract' : 'unite';
        const len = vecLayer.vectorShapes.length;
        const merged = runPathfinderOperation(vecLayer.vectorShapes[len - 2], vecLayer.vectorShapes[len - 1], op);
        if (merged) {
          replaceVectorShapesOnLayer(vecLayer.id, [...vecLayer.vectorShapes.slice(0, len - 2), merged], `Shape Builder (${op})`);
          showToast(e.altKey ? 'Shape Builder：已減去重疊形狀' : 'Shape Builder：已合併交疊形狀');
        }
      }
      return;
    }

    // Vector Lineart freehand stroke
    if (activeTool === 'pencil-vector' || activeLayer.type === 'vector-lineart') {
      isDrawingRef.current = true;
      const p = e.pressure > 0 ? e.pressure : 0.7;
      liveLineartPtsRef.current = [{ x: pt.x, y: pt.y, width: Math.max(1.5, brush.size * p * 0.4), pressure: p }];
      return;
    }

    // Vector Shape / Comic Frame / Speech Bubble drag start
    if (['shape-rect', 'shape-ellipse', 'shape-polygon', 'shape-star', 'pen', 'g2-curve', 'comic-frame', 'speech-bubble'].includes(activeTool)) {
      isDrawingRef.current = true;
      return;
    }

    // Standard Raster Brush Drawing
    if (activeLayer.locked) {
      showToast('目前圖層已鎖定，無法繪製');
      return;
    }
    isDrawingRef.current = true;
    const sc = prepareScratchRaster();
    const sctx = sc.getContext('2d')!;
    const liveMask = getLiveSelectionMask();
    const snapped = applySmartRulerSnap(pt, pt, viewport.rulerMode, doc.width, doc.height);
    snapped.forEach((sp) => {
      stampBrushDab(
        sctx,
        sp.x,
        sp.y,
        sp.x,
        sp.y,
        activeTool,
        foregroundColor,
        brush,
        e.pressure || 0.75,
        e.tiltX || 0,
        e.tiltY || 0,
        pigmentMixMode,
        selection.active ? liveMask.mask : null,
        doc.width,
        doc.height
      );
    });
    const mainCtx = canvasRef.current?.getContext('2d');
    if (mainCtx) mainCtx.drawImage(sc, 0, 0);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    // Handle active 2-finger pinch zoom & rotate respecting 3-stage Viewport Lock
    if (e.pointerType === 'touch' && activeTouchesRef.current.has(e.pointerId)) {
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY, t: Date.now() });
      if (activeTouchesRef.current.size === 2 && pinchStartRef.current) {
        const pts = Array.from(activeTouchesRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const angle = (Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI;
        if (Math.abs(dist - pinchStartRef.current.dist) > 10) {
          pinchStartRef.current.moved = true;
        }
        const perms = getViewportGesturePermissions(viewport.viewportLock);
        const patch: Partial<typeof viewport> = {};
        if (perms.allowZoom) {
          patch.zoom = Math.max(0.2, Math.min(5, Number((pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist)).toFixed(2))));
        }
        if (perms.allowRotate) {
          patch.rotation = Math.round(pinchStartRef.current.rot + (angle - pinchStartRef.current.angle));
        }
        if (Object.keys(patch).length > 0) setViewport(patch);
        return;
      }
    }

    if (isPanningRef.current) {
      const dx = e.clientX - panOriginRef.current.x;
      const dy = e.clientY - panOriginRef.current.y;
      if (activeTool === 'rotate-canvas') {
        setViewport({ rotation: Math.round(panOriginRef.current.rotation + dx * 0.4) });
      } else {
        setViewport({ panX: panOriginRef.current.panX + dx, panY: panOriginRef.current.panY + dy });
      }
      return;
    }

    if (!isDrawingRef.current || !lastPtRef.current || !startPtRef.current) return;
    const rawPt = screenToCanvasPoint(e.clientX, e.clientY);
    const pt = stabilizeStrokePoint(lastPtRef.current, rawPt, brush.stabilizer);

    // Vector Lineart preview
    if (activeTool === 'pencil-vector' || activeLayer.type === 'vector-lineart') {
      const p = e.pressure > 0 ? e.pressure : 0.7;
      liveLineartPtsRef.current.push({ x: pt.x, y: pt.y, width: Math.max(1.5, brush.size * p * 0.4), pressure: p });
      const octx = overlayCanvasRef.current?.getContext('2d');
      if (octx) {
        octx.strokeStyle = foregroundColor;
        octx.lineWidth = Math.max(1.5, brush.size * p * 0.4);
        octx.lineCap = 'round';
        octx.beginPath();
        octx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
        octx.lineTo(pt.x, pt.y);
        octx.stroke();
      }
      lastPtRef.current = pt;
      return;
    }

    // Vector Shape Rubberband preview
    if (['shape-rect', 'shape-ellipse', 'shape-polygon', 'shape-star', 'pen', 'g2-curve', 'comic-frame', 'speech-bubble'].includes(activeTool)) {
      const octx = overlayCanvasRef.current?.getContext('2d');
      if (octx) {
        octx.clearRect(0, 0, doc.width, doc.height);
        octx.strokeStyle = '#38BDF8';
        octx.lineWidth = 1.5;
        octx.setLineDash([5, 4]);
        octx.strokeRect(
          Math.min(startPtRef.current.x, pt.x),
          Math.min(startPtRef.current.y, pt.y),
          Math.abs(pt.x - startPtRef.current.x),
          Math.abs(pt.y - startPtRef.current.y)
        );
      }
      lastPtRef.current = pt;
      return;
    }

    // Raster Brush Dab Interpolation
    const sc = scratchLayerCanvasRef.current;
    if (!sc) return;
    const sctx = sc.getContext('2d')!;
    const liveMask = getLiveSelectionMask();
    const dist = Math.hypot(pt.x - lastPtRef.current.x, pt.y - lastPtRef.current.y);
    const step = Math.max(2, brush.size * 0.22);
    const steps = Math.max(1, Math.ceil(dist / step));

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const ix = lastPtRef.current.x + (pt.x - lastPtRef.current.x) * t;
      const iy = lastPtRef.current.y + (pt.y - lastPtRef.current.y) * t;
      const snapped = applySmartRulerSnap({ x: ix, y: iy }, startPtRef.current, viewport.rulerMode, doc.width, doc.height);
      snapped.forEach((sp) => {
        stampBrushDab(
          sctx,
          sp.x,
          sp.y,
          lastPtRef.current!.x,
          lastPtRef.current!.y,
          activeTool,
          foregroundColor,
          brush,
          e.pressure || 0.75,
          e.tiltX || 0,
          e.tiltY || 0,
          pigmentMixMode,
          selection.active ? liveMask.mask : null,
          doc.width,
          doc.height
        );
      });
    }
    const mainCtx = canvasRef.current?.getContext('2d');
    if (mainCtx) mainCtx.drawImage(sc, 0, 0);
    lastPtRef.current = pt;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    // Check 2-finger tap Undo & 3-finger tap Redo on touch end
    if (e.pointerType === 'touch') {
      activeTouchesRef.current.delete(e.pointerId);
      if (activeTouchesRef.current.size === 0 && pinchStartRef.current) {
        if (!pinchStartRef.current.moved) {
          if (pinchStartRef.current.maxPointers === 2) undo();
          else if (pinchStartRef.current.maxPointers >= 3) redo();
        }
        pinchStartRef.current = null;
      }
    }

    if (isPanningRef.current) {
      isPanningRef.current = false;
      return;
    }

    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    // Commit Vector Lineart stroke
    if ((activeTool === 'pencil-vector' || activeLayer.type === 'vector-lineart') && liveLineartPtsRef.current.length >= 2) {
      addLineartStrokeToActiveLayer({
        id: `stroke-${Date.now()}`,
        points: liveLineartPtsRef.current,
        color: foregroundColor,
        opacity: brush.opacity / 100,
      });
      liveLineartPtsRef.current = [];
      return;
    }

    // Commit Vector Shape / Comic Frame / Speech Bubble
    if (
      startPtRef.current &&
      lastPtRef.current &&
      ['shape-rect', 'shape-ellipse', 'shape-polygon', 'shape-star', 'pen', 'g2-curve', 'comic-frame', 'speech-bubble'].includes(activeTool)
    ) {
      const x = Math.min(startPtRef.current.x, lastPtRef.current.x);
      const y = Math.min(startPtRef.current.y, lastPtRef.current.y);
      const w = Math.max(48, Math.abs(lastPtRef.current.x - startPtRef.current.x));
      const h = Math.max(48, Math.abs(lastPtRef.current.y - startPtRef.current.y));
      const kindMap: Record<string, VectorShapeItem['kind']> = {
        'shape-rect': 'rect',
        'shape-ellipse': 'ellipse',
        'shape-polygon': 'polygon',
        'shape-star': 'star',
        'comic-frame': 'comic-frame',
        'speech-bubble': 'speech-bubble',
        pen: 'path',
        'g2-curve': 'path',
      };
      const kind = kindMap[activeTool] || 'rect';
      addVectorShapeToActiveLayer({
        id: `vec-${Date.now()}`,
        kind,
        x,
        y,
        width: w,
        height: h,
        rotation: 0,
        points:
          kind === 'path'
            ? [
                { x, y: y + h * 0.5 },
                { x: x + w * 0.5, y },
                { x: x + w, y: y + h * 0.5 },
                { x: x + w * 0.5, y: y + h },
              ]
            : [],
        closed: true,
        fill: kind === 'comic-frame' ? 'none' : kind === 'speech-bubble' ? '#FFFFFF' : foregroundColor,
        stroke: kind === 'comic-frame' ? '#F4F4F5' : '#18181B',
        strokeWidth: kind === 'comic-frame' ? 4 : 2,
      });
      return;
    }

    // Commit Raster Stroke to active layer & capture Time-lapse snapshot
    if (scratchLayerCanvasRef.current) {
      const dataUrl = scratchLayerCanvasRef.current.toDataURL('image/png');
      if (activeLayer.type === 'raster') {
        updateLayerRaster(activeLayer.id, dataUrl, `筆刷繪製 (${brush.name})`);
      } else {
        addLayer('raster', '繪圖點陣層', dataUrl);
      }
      if (canvasRef.current) {
        addTimelapseFrame(canvasRef.current.toDataURL('image/jpeg', 0.6));
      }
      scratchLayerCanvasRef.current = null;
    }
  };

  // Custom SVG filter XML collected from active layer if present
  const customSvgXml = activeLayer.fxStack.find((f) => f.enabled && f.category === 'svg-filter')?.params.xml;

  return (
    <div
      ref={containerRef}
      data-testid="studio-canvas-viewport"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="flex-1 relative overflow-hidden bg-[#141417] canvas-gesture-lock flex items-center justify-center"
    >
      {/* Hidden SVG colorblindness proofing & custom user SVG filter definitions */}
      <svg className="w-0 h-0 absolute" aria-hidden="true">
        <defs>
          <filter id="coloroox-protanopia">
            <feColorMatrix type="matrix" values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0" />
          </filter>
          <filter id="coloroox-deuteranopia">
            <feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0" />
          </filter>
          <filter id="coloroox-tritanopia">
            <feColorMatrix type="matrix" values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0" />
          </filter>
          {typeof customSvgXml === 'string' && customSvgXml.trim().startsWith('<fe') && (
            <filter
              id="coloroox-custom-svg"
              dangerouslySetInnerHTML={{ __html: customSvgXml }}
            />
          )}
        </defs>
      </svg>

      {/* Top & Left Precision Rulers */}
      {viewport.showRulers && (
        <>
          <div className="absolute top-0 left-5 right-0 h-5 bg-[#1B1B1F] border-b border-zinc-800 flex items-end overflow-hidden pointer-events-none z-20">
            {Array.from({ length: 24 }).map((_, i) => (
              <div
                key={i}
                className="w-16 shrink-0 border-l border-zinc-700 h-2.5 text-[9px] text-zinc-500 pl-1 font-mono-tabular leading-none"
              >
                {Math.round((i * 64) / Math.max(0.25, viewport.zoom))}
              </div>
            ))}
          </div>
          <div className="absolute top-5 left-0 bottom-0 w-5 bg-[#1B1B1F] border-r border-zinc-800 flex flex-col overflow-hidden pointer-events-none z-20">
            {Array.from({ length: 18 }).map((_, i) => (
              <div
                key={i}
                className="h-16 shrink-0 border-t border-zinc-700 w-full text-[8px] text-zinc-500 pt-0.5 pl-0.5 font-mono-tabular"
              >
                {Math.round((i * 64) / Math.max(0.25, viewport.zoom))}
              </div>
            ))}
          </div>
        </>
      )}

      {/* GPU-Accelerated Transformed Infinite Canvas Surface */}
      <div
        className="relative shrink-0 studio-checkerboard shadow-2xl border border-zinc-700/80 origin-center will-change-transform"
        style={{
          width: doc.width,
          height: doc.height,
          transform: `translate3d(${viewport.panX}px, ${viewport.panY}px, 0) scale(${effectiveScale}) rotate(${viewport.rotation}deg)`,
          filter: [
            getColorProofCssFilter(colorProofMode),
            customSvgXml ? 'url(#coloroox-custom-svg)' : '',
          ]
            .filter((s) => s && s !== 'none')
            .join(' ') || 'none',
        }}
      >
        <canvas
          ref={canvasRef}
          data-testid="studio-main-canvas"
          className="block w-full h-full pointer-events-none"
        />
        <canvas
          ref={overlayCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
      </div>

      {/* Low-Distraction Corner Viewport Lock Badge */}
      {viewport.viewportLock !== 'unlocked' && (
        <div
          data-testid="viewport-lock-badge"
          className="absolute top-7 right-3 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-900/90 border border-amber-500/40 text-amber-300 text-xs font-medium pointer-events-none"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>{getViewportLockLabel(viewport.viewportLock)}</span>
        </div>
      )}

      {/* Tablet / Touch Edge Dual Quick Rings (Brush Size + Opacity + Quick Eyedropper) */}
      {viewport.tabletRingsEnabled && (
        <div className="absolute left-7 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-3 bg-zinc-900/90 border border-zinc-700 rounded-2xl p-2.5 shadow-2xl">
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] text-zinc-400">筆刷大小</span>
            <input
              type="range"
              min={2}
              max={120}
              value={brush.size}
              onChange={(e) => updateBrush({ size: Number(e.target.value) })}
              className="w-20 accent-blue-500"
              aria-label="圓環筆刷大小"
            />
            <span className="text-[11px] font-mono-tabular text-zinc-200">{brush.size}px</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] text-zinc-400">不透明度</span>
            <input
              type="range"
              min={10}
              max={100}
              value={brush.opacity}
              onChange={(e) => updateBrush({ opacity: Number(e.target.value) })}
              className="w-20 accent-amber-500"
              aria-label="圓環不透明度"
            />
            <span className="text-[11px] font-mono-tabular text-zinc-200">{brush.opacity}%</span>
          </div>
          <button
            type="button"
            onClick={() => useStudioStore.getState().setActiveTool('eyedropper')}
            className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-100"
          >
            <Pipette className="w-3.5 h-3.5 text-blue-400" />
            <span>快速吸色</span>
          </button>
        </div>
      )}

      {/* Subtle Bottom-Right Zoom / Rotation HUD */}
      <div className="absolute bottom-3 right-3 z-20 flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#18181B]/90 border border-zinc-800 text-[11px] text-zinc-400 font-mono-tabular">
        <span>{Math.round(viewport.zoom * 100)}%</span>
        <span aria-hidden="true">·</span>
        <span>{viewport.rotation}°</span>
        <span aria-hidden="true">·</span>
        <span>{doc.width}×{doc.height}px</span>
        <button
          type="button"
          onClick={resetViewportTransform}
          title="置中並歸零角度"
          aria-label="置中並歸零角度"
          className="p-0.5 text-zinc-400 hover:text-white"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
