import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Eye, Lock, Palette, RefreshCw, Sparkles } from 'lucide-react';
import type { ColorProofMode, ColorWheelSpace } from '../types/studio';
import { useStudioStore } from '../store/useStudioStore';
import {
  clampColorToGamutMask,
  hexToRgb,
  hsbToRgb,
  isOutOfCmykGamut,
  mixPigmentKubelkaMunk,
  mixRgbOptical,
  oklchToRgb,
  remapColorToPalette,
  rgbToCmyk,
  rgbToHex,
  rgbToHsb,
  rgbToOklch,
} from '../core/colorEngine';
import { getCompositeCanvas } from '../core/canvasBridge';

export const ColorWheelPanel: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const foregroundColor = useStudioStore((s) => s.foregroundColor);
  const backgroundColorSwatch = useStudioStore((s) => s.backgroundColorSwatch);
  const setForegroundColor = useStudioStore((s) => s.setForegroundColor);
  const colorWheelSpace = useStudioStore((s) => s.colorWheelSpace);
  const setColorWheelSpace = useStudioStore((s) => s.setColorWheelSpace);
  const pigmentMixMode = useStudioStore((s) => s.pigmentMixMode);
  const setPigmentMixMode = useStudioStore((s) => s.setPigmentMixMode);
  const colorProofMode = useStudioStore((s) => s.colorProofMode);
  const setColorProofMode = useStudioStore((s) => s.setColorProofMode);
  const gamutMaskEnabled = useStudioStore((s) => s.gamutMaskEnabled);
  const setGamutMaskEnabled = useStudioStore((s) => s.setGamutMaskEnabled);
  const gamutMaskPolygon = useStudioStore((s) => s.gamutMaskPolygon);
  const swatches = useStudioStore((s) => s.swatches);
  const colorwayVariants = useStudioStore((s) => s.colorwayVariants);
  const applyColorwayToSwatches = useStudioStore((s) => s.applyColorwayToSwatches);
  const addLayer = useStudioStore((s) => s.addLayer);
  const showToast = useStudioStore((s) => s.showToast);

  const wheelRef = useRef<HTMLCanvasElement>(null);
  const [mixRatio, setMixRatio] = useState(50);
  const [showColorways, setShowColorways] = useState(false);

  const rgb = hexToRgb(foregroundColor);
  const hsb = rgbToHsb(rgb);
  const cmyk = rgbToCmyk(rgb);
  const oklch = rgbToOklch(rgb);
  const outOfGamut = isOutOfCmykGamut(foregroundColor);

  const mixedHex =
    pigmentMixMode === 'kubelka-munk'
      ? mixPigmentKubelkaMunk(foregroundColor, backgroundColorSwatch, mixRatio / 100)
      : mixRgbOptical(foregroundColor, backgroundColorSwatch, mixRatio / 100);

  // Render interactive Hue/Saturation Color Wheel + Gamut Mask Polygon
  useEffect(() => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 4;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);

    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > radius) continue;
        let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (angle < 0) angle += 360;
        const sat = (dist / radius) * 100;
        const col =
          colorWheelSpace === 'OKLCH'
            ? oklchToRgb({ l: Math.max(0.25, oklch.l), c: (dist / radius) * 0.28, h: angle })
            : hsbToRgb({ h: angle, s: sat, b: Math.max(30, hsb.b) });
        const idx = (y * size + x) * 4;
        d[idx] = col.r;
        d[idx + 1] = col.g;
        d[idx + 2] = col.b;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Draw Gamut Mask overlay polygon
    if (gamutMaskEnabled && gamutMaskPolygon.length >= 3) {
      ctx.save();
      ctx.fillStyle = 'rgba(24,24,27,0.68)';
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      gamutMaskPolygon.forEach((pt, idx) => {
        const rad = (pt.angle * Math.PI) / 180;
        const px = cx + Math.cos(rad) * pt.radius * radius;
        const py = cy + Math.sin(rad) * pt.radius * radius;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill('evenodd');

      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      gamutMaskPolygon.forEach((pt, idx) => {
        const rad = (pt.angle * Math.PI) / 180;
        const px = cx + Math.cos(rad) * pt.radius * radius;
        const py = cy + Math.sin(rad) * pt.radius * radius;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Current selected color reticle
    const selRad = (hsb.h * Math.PI) / 180;
    const selR = (hsb.s / 100) * radius;
    const sx = cx + Math.cos(selRad) * selR;
    const sy = cy + Math.sin(selRad) * selR;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.stroke();
  }, [colorWheelSpace, hsb.h, hsb.s, hsb.b, oklch.l, gamutMaskEnabled, gamutMaskPolygon]);

  const handleWheelPick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.buttons === 0 && e.type === 'pointermove') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const dx = e.clientX - rect.left - cx;
    const dy = e.clientY - rect.top - cy;
    const radius = rect.width / 2 - 4;
    const dist = Math.min(radius, Math.hypot(dx, dy));
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (angle < 0) angle += 360;
    const picked =
      colorWheelSpace === 'OKLCH'
        ? rgbToHex(oklchToRgb({ l: Math.max(0.25, oklch.l), c: (dist / radius) * 0.28, h: angle }))
        : rgbToHex(hsbToRgb({ h: angle, s: (dist / radius) * 100, b: Math.max(30, hsb.b) }));
    setForegroundColor(picked);
  };

  const handleLiveRecolorCanvas = (targetPalette: string[], label: string) => {
    const comp = getCompositeCanvas();
    if (!comp) return;
    const c = document.createElement('canvas');
    c.width = comp.width;
    c.height = comp.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(comp, 0, 0);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      const mapped = remapColorToPalette({ r: d[i], g: d[i + 1], b: d[i + 2] }, targetPalette, 0.85);
      d[i] = mapped.r;
      d[i + 1] = mapped.g;
      d[i + 2] = mapped.b;
    }
    ctx.putImageData(img, 0, 0);
    addLayer('raster', `全域換色：${label}`, c.toDataURL('image/png'));
    showToast(`已將畫布全域換色為「${label}」`);
  };

  return (
    <div className="p-2.5 border-b border-zinc-800 space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-zinc-200 flex items-center gap-1.5 whitespace-nowrap">
          <Palette className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span>OKLCH 色輪</span>
        </span>
        <div className="flex items-center gap-0.5 bg-[#18181B] p-0.5 rounded border border-zinc-800">
          {(['OKLCH', 'HSB', 'RGB', 'CMYK'] as ColorWheelSpace[]).map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setColorWheelSpace(sp)}
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tabular transition-colors ${
                colorWheelSpace === sp ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {sp}
            </button>
          ))}
        </div>
      </div>

      {/* Wheel + Live Readouts */}
      <div className="flex items-center gap-3">
        <canvas
          ref={wheelRef}
          width={compact ? 112 : 124}
          height={compact ? 112 : 124}
          onPointerDown={handleWheelPick}
          onPointerMove={handleWheelPick}
          className="rounded-full cursor-crosshair shrink-0 border border-zinc-700"
        />

        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded border border-zinc-600 shrink-0"
              style={{ backgroundColor: foregroundColor }}
            />
            <input
              type="text"
              value={foregroundColor}
              onChange={(e) => {
                if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) setForegroundColor(e.target.value);
              }}
              aria-label="HEX 色碼"
              className="w-20 bg-[#18181B] border border-zinc-700 rounded px-1.5 py-1 text-[11px] font-mono-tabular text-zinc-100"
            />
          </div>

          <div className="text-[10px] font-mono-tabular text-zinc-400 space-y-0.5">
            {colorWheelSpace === 'OKLCH' && (
              <div>L {(oklch.l * 100).toFixed(0)}% · C {oklch.c.toFixed(2)} · H {oklch.h}°</div>
            )}
            {colorWheelSpace === 'CMYK' && (
              <div>C{cmyk.c} M{cmyk.m} Y{cmyk.y} K{cmyk.k}</div>
            )}
            {colorWheelSpace === 'RGB' && (
              <div>R{rgb.r} G{rgb.g} B{rgb.b}</div>
            )}
            {colorWheelSpace === 'HSB' && (
              <div>H{hsb.h}° S{hsb.s}% B{hsb.b}%</div>
            )}
          </div>

          {/* Brightness / Lightness Slider */}
          <input
            type="range"
            min={5}
            max={100}
            value={colorWheelSpace === 'OKLCH' ? Math.round(oklch.l * 100) : hsb.b}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (colorWheelSpace === 'OKLCH') {
                setForegroundColor(rgbToHex(oklchToRgb({ ...oklch, l: v / 100 })));
              } else {
                setForegroundColor(rgbToHex(hsbToRgb({ ...hsb, b: v })));
              }
            }}
            aria-label="明度調整"
            className="w-full accent-blue-500"
          />

          {outOfGamut && (
            <div className="flex items-center gap-1 text-[10px] text-amber-400">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span>CMYK 溢色警告</span>
            </div>
          )}
        </div>
      </div>

      {/* Gamut Masking + Proofing Bar */}
      <div className="flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={() => setGamutMaskEnabled(!gamutMaskEnabled)}
          aria-pressed={gamutMaskEnabled}
          className={`flex items-center gap-1 px-2 py-1 rounded border text-[11px] transition-colors ${
            gamutMaskEnabled
              ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
              : 'bg-[#18181B] border-zinc-700 text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          <Lock className="w-3 h-3" />
          <span>色域遮罩</span>
        </button>

        <div className="flex items-center gap-1">
          <Eye className="w-3 h-3 text-zinc-400" />
          <select
            value={colorProofMode}
            onChange={(e) => setColorProofMode(e.target.value as ColorProofMode)}
            aria-label="校色與視覺模擬"
            className="bg-[#18181B] border border-zinc-700 rounded px-1.5 py-1 text-[11px] text-zinc-200"
          >
            <option value="none">標準檢視</option>
            <option value="grayscale">明度灰階檢視</option>
            <option value="cmyk-gamut">CMYK 印刷模擬</option>
            <option value="protanopia">紅色盲模擬</option>
            <option value="deuteranopia">綠色盲模擬</option>
            <option value="tritanopia">藍色盲模擬</option>
          </select>
        </div>
      </div>

      {/* Kubelka-Munk Physical Pigment Mixer */}
      <div className="bg-[#18181B] border border-zinc-800 rounded-md p-2 space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-zinc-400">顏料混色實驗</span>
          <button
            type="button"
            onClick={() =>
              setPigmentMixMode(pigmentMixMode === 'kubelka-munk' ? 'rgb' : 'kubelka-munk')
            }
            className="text-blue-400 hover:text-blue-300 font-medium"
          >
            {pigmentMixMode === 'kubelka-munk' ? 'Kubelka-Munk 物理減法' : 'RGB 光學混色'}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded border border-zinc-700" style={{ backgroundColor: foregroundColor }} />
          <input
            type="range"
            min={0}
            max={100}
            value={mixRatio}
            onChange={(e) => setMixRatio(Number(e.target.value))}
            aria-label="混色比例"
            className="flex-1 accent-amber-500"
          />
          <div className="w-5 h-5 rounded border border-zinc-700" style={{ backgroundColor: backgroundColorSwatch }} />
          <button
            type="button"
            onClick={() => setForegroundColor(mixedHex)}
            title={`點擊採用混合色 ${mixedHex}`}
            aria-label={`採用混合色 ${mixedHex}`}
            className="w-7 h-5 rounded border border-white/70 shrink-0"
            style={{ backgroundColor: mixedHex }}
          />
        </div>
      </div>

      {/* StyleDNA & Studio Swatches */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] text-zinc-400">
          <span>色票庫（點選即填色）</span>
          <button
            type="button"
            onClick={() => setShowColorways((v) => !v)}
            className="text-amber-300 hover:text-amber-200 flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3" />
            <span>{showColorways ? '收起配色牆' : '60-30-10 配色牆'}</span>
          </button>
        </div>
        <div className="grid grid-cols-8 gap-1">
          {swatches.map((hex, i) => {
            const safeHex = gamutMaskEnabled ? clampColorToGamutMask(hex, gamutMaskPolygon) : hex;
            return (
              <button
                key={`${hex}-${i}`}
                type="button"
                onClick={() => setForegroundColor(safeHex)}
                title={safeHex}
                aria-label={`色票 ${safeHex}`}
                className="h-5 rounded-sm border border-zinc-700 hover:scale-105 transition-transform"
                style={{ backgroundColor: safeHex }}
              />
            );
          })}
        </div>
      </div>

      {/* Expandable 60-30-10 Colorway Wall + Live Recolor */}
      {showColorways && (
        <div className="space-y-1.5 pt-1 max-h-48 overflow-y-auto studio-scroll">
          {colorwayVariants.map((cw) => (
            <div
              key={cw.id}
              className="bg-[#18181B] border border-zinc-800 rounded p-1.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0 flex-1">
                <div className="text-[11px] text-zinc-200 truncate">{cw.name}</div>
                <div className="flex h-2.5 rounded overflow-hidden mt-1 border border-zinc-700">
                  <div style={{ width: '60%', backgroundColor: cw.dominant60 }} />
                  <div style={{ width: '30%', backgroundColor: cw.secondary30 }} />
                  <div style={{ width: '10%', backgroundColor: cw.accent10 }} />
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => applyColorwayToSwatches(cw)}
                  className="px-1.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-200"
                >
                  色票
                </button>
                <button
                  type="button"
                  onClick={() => handleLiveRecolorCanvas(cw.palette, cw.name)}
                  title="全域智慧換色"
                  className="px-1.5 py-1 rounded bg-blue-600/80 hover:bg-blue-500 text-[10px] text-white flex items-center gap-0.5"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  <span>換色</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
