import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, RefreshCw, Search, Sliders, Sparkles, Wand2, X } from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import {
  applyFXItemToCanvas,
  applyLiquifyBrush,
  PS_FILTER_GALLERY,
  PS_STANDARD_FILTERS,
  type FilterCatalogEntry,
} from '../core/fxPipeline';
import { getCompositeCanvas } from '../core/canvasBridge';
import type { FXStackItem } from '../types/studio';

type LiquifyMode = 'push' | 'twirl-cw' | 'twirl-ccw' | 'pucker' | 'bloat' | 'reconstruct';

const LIQUIFY_TOOLS: { id: LiquifyMode; label: string }[] = [
  { id: 'push', label: '向前彎曲' },
  { id: 'twirl-cw', label: '順時針旋轉' },
  { id: 'twirl-ccw', label: '逆時針旋轉' },
  { id: 'pucker', label: '縮攏' },
  { id: 'bloat', label: '膨脹' },
  { id: 'reconstruct', label: '重建還原' },
];

export const FilterGalleryModal: React.FC = () => {
  const activeModal = useStudioStore((s) => s.activeModal);
  const setActiveModal = useStudioStore((s) => s.setActiveModal);
  const documents = useStudioStore((s) => s.documents);
  const activeDocId = useStudioStore((s) => s.activeDocId);
  const swatches = useStudioStore((s) => s.swatches);
  const addFXToLayer = useStudioStore((s) => s.addFXToLayer);
  const updateLayerRaster = useStudioStore((s) => s.updateLayerRaster);
  const addLayer = useStudioStore((s) => s.addLayer);
  const showToast = useStudioStore((s) => s.showToast);

  const doc = documents.find((d) => d.id === activeDocId) || documents[0];
  const isOpen = activeModal === 'filter-gallery' || activeModal === 'liquify';

  const [tab, setTab] = useState<'gallery' | 'standard' | 'liquify' | 'vanishing' | 'warp'>(
    activeModal === 'liquify' ? 'liquify' : 'gallery'
  );
  const [search, setSearch] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<FilterCatalogEntry>(PS_FILTER_GALLERY[0]);
  const [params, setParams] = useState<Record<string, number | string | boolean>>(
    PS_FILTER_GALLERY[0].defaultParams
  );

  // Liquify & interactive canvas state
  const [liquifyMode, setLiquifyMode] = useState<LiquifyMode>('push');
  const [liquifyRadius, setLiquifyRadius] = useState(42);
  const [vpTilt, setVpTilt] = useState(18);
  const [vpPitch, setVpPitch] = useState(-10);
  const [meshBend, setMeshBend] = useState(24);
  const [puppetPinOffset, setPuppetPinOffset] = useState(16);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const baseImageRef = useRef<HTMLCanvasElement | null>(null);
  const originalImageDataRef = useRef<ImageData | null>(null);
  const draggingRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (activeModal === 'liquify') setTab('liquify');
    else if (activeModal === 'filter-gallery') setTab('gallery');
  }, [activeModal]);

  // Capture current composite canvas as base snapshot when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const live = getCompositeCanvas();
    const snap = document.createElement('canvas');
    snap.width = 480;
    snap.height = 340;
    const sctx = snap.getContext('2d')!;
    if (live && live.width > 0) {
      sctx.drawImage(live, 0, 0, snap.width, snap.height);
    } else {
      const grad = sctx.createLinearGradient(0, 0, 480, 340);
      grad.addColorStop(0, '#1E3A8A');
      grad.addColorStop(0.5, '#3B82F6');
      grad.addColorStop(1, '#F59E0B');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 480, 340);
    }
    baseImageRef.current = snap;
    originalImageDataRef.current = sctx.getImageData(0, 0, snap.width, snap.height);

    const pCanvas = previewCanvasRef.current;
    if (pCanvas) {
      const pctx = pCanvas.getContext('2d')!;
      pctx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      pctx.drawImage(snap, 0, 0);
    }
  }, [isOpen]);

  // Render live shader preview when selecting gallery/standard filter or tuning params
  useEffect(() => {
    if (!isOpen || !baseImageRef.current || !previewCanvasRef.current) return;
    if (tab === 'liquify') return;

    const pCanvas = previewCanvasRef.current;
    const ctx = pCanvas.getContext('2d')!;
    ctx.clearRect(0, 0, pCanvas.width, pCanvas.height);

    if (tab === 'vanishing') {
      ctx.save();
      ctx.fillStyle = '#18181B';
      ctx.fillRect(0, 0, pCanvas.width, pCanvas.height);
      // Draw perspective-warped plane grid
      const skewX = vpTilt * 0.012;
      const skewY = vpPitch * 0.01;
      ctx.translate(pCanvas.width / 2, pCanvas.height / 2);
      ctx.transform(1, skewY, skewX, 0.85, 0, 0);
      ctx.drawImage(baseImageRef.current, -200, -140, 400, 280);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1;
      for (let i = -200; i <= 200; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, -140);
        ctx.lineTo(i, 140);
        ctx.stroke();
      }
      for (let j = -140; j <= 140; j += 35) {
        ctx.beginPath();
        ctx.moveTo(-200, j);
        ctx.lineTo(200, j);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (tab === 'warp') {
      ctx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      const src = baseImageRef.current;
      const slices = 32;
      const sw = src.width / slices;
      for (let i = 0; i < slices; i++) {
        const t = i / (slices - 1);
        const yOff = Math.sin(t * Math.PI) * meshBend + Math.sin(t * Math.PI * 2) * puppetPinOffset * 0.6;
        ctx.drawImage(src, i * sw, 0, sw, src.height, i * sw, yOff, sw + 0.5, src.height);
      }
      // Draw 3 puppet warp pins
      ctx.fillStyle = '#F59E0B';
      [0.2, 0.5, 0.8].forEach((tx, idx) => {
        const py = pCanvas.height * 0.5 + (idx === 1 ? meshBend : puppetPinOffset * 0.4);
        ctx.beginPath();
        ctx.arc(pCanvas.width * tx, py, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
      return;
    }

    ctx.drawImage(baseImageRef.current, 0, 0);
    const previewFx: FXStackItem = {
      id: 'preview-fx',
      category: selectedEntry.category,
      effectKey: selectedEntry.key,
      label: selectedEntry.label,
      enabled: true,
      opacity: 100,
      params,
    };
    applyFXItemToCanvas(ctx, pCanvas.width, pCanvas.height, previewFx, swatches);
  }, [isOpen, tab, selectedEntry, params, swatches, vpTilt, vpPitch, meshBend, puppetPinOffset]);

  const catalogList = useMemo(() => {
    const base = tab === 'standard' ? PS_STANDARD_FILTERS : PS_FILTER_GALLERY;
    if (!search.trim()) return base;
    const q = search.toLowerCase();
    return base.filter((e) => e.label.toLowerCase().includes(q) || e.group.toLowerCase().includes(q));
  }, [tab, search]);

  const groupedCatalog = useMemo(() => {
    const map = new Map<string, FilterCatalogEntry[]>();
    catalogList.forEach((entry) => {
      const list = map.get(entry.group) || [];
      list.push(entry);
      map.set(entry.group, list);
    });
    return Array.from(map.entries());
  }, [catalogList]);

  if (!isOpen) return null;

  const handleSelectEntry = (entry: FilterCatalogEntry) => {
    setSelectedEntry(entry);
    setParams({ ...entry.defaultParams });
  };

  const handleLiquifyPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tab !== 'liquify') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * e.currentTarget.width;
    const y = ((e.clientY - rect.top) / rect.height) * e.currentTarget.height;
    draggingRef.current = { x, y };
    e.currentTarget.setPointerCapture(e.pointerId);
    const ctx = e.currentTarget.getContext('2d');
    if (ctx && liquifyMode !== 'push') {
      applyLiquifyBrush(
        ctx,
        e.currentTarget.width,
        e.currentTarget.height,
        x,
        y,
        0,
        0,
        liquifyRadius,
        liquifyMode,
        originalImageDataRef.current
      );
    }
  };

  const handleLiquifyPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tab !== 'liquify' || !draggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * e.currentTarget.width;
    const y = ((e.clientY - rect.top) / rect.height) * e.currentTarget.height;
    const dx = x - draggingRef.current.x;
    const dy = y - draggingRef.current.y;
    draggingRef.current = { x, y };
    const ctx = e.currentTarget.getContext('2d');
    if (ctx) {
      applyLiquifyBrush(
        ctx,
        e.currentTarget.width,
        e.currentTarget.height,
        x,
        y,
        dx,
        dy,
        liquifyRadius,
        liquifyMode,
        originalImageDataRef.current
      );
    }
  };

  const handleResetLiquify = () => {
    const pCanvas = previewCanvasRef.current;
    if (pCanvas && baseImageRef.current) {
      const ctx = pCanvas.getContext('2d')!;
      ctx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      ctx.drawImage(baseImageRef.current, 0, 0);
    }
  };

  const handleCommit = () => {
    if (tab === 'gallery' || tab === 'standard') {
      addFXToLayer(doc.activeLayerId, {
        id: `fx-${Date.now()}`,
        category: selectedEntry.category,
        effectKey: selectedEntry.key,
        label: selectedEntry.label,
        enabled: true,
        opacity: 100,
        params: { ...params },
      });
      showToast(`已非破壞性套用濾鏡：${selectedEntry.label}`);
      setActiveModal('none');
      return;
    }

    // Commit Liquify / Vanishing Point / Mesh-Puppet Warp result to raster layer
    const pCanvas = previewCanvasRef.current;
    if (!pCanvas) return;
    const scaled = document.createElement('canvas');
    scaled.width = doc.width;
    scaled.height = doc.height;
    const sctx = scaled.getContext('2d')!;
    sctx.drawImage(pCanvas, 0, 0, doc.width, doc.height);
    const dataUrl = scaled.toDataURL('image/png');

    const activeLayer = doc.layers.find((l) => l.id === doc.activeLayerId);
    const labelMap = {
      liquify: '液化變形',
      vanishing: '消失點透視貼圖',
      warp: '網格與操控變形',
    } as const;
    if (activeLayer && activeLayer.type === 'raster') {
      updateLayerRaster(activeLayer.id, dataUrl, labelMap[tab]);
    } else {
      addLayer('raster', labelMap[tab], dataUrl);
    }
    showToast(`已套用「${labelMap[tab]}」至畫布圖層`);
    setActiveModal('none');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="濾鏡收藏館與互動變形工作室"
        className="w-full max-w-5xl h-[84vh] bg-[#18181B] border border-zinc-700 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header + Tabs */}
        <div className="px-4 py-3 bg-[#202026] border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-zinc-100">
              PS 濾鏡收藏館（47+32）與互動變形視窗
            </h2>
          </div>

          <div className="flex items-center gap-1 bg-[#18181B] p-1 rounded-lg border border-zinc-800 text-xs">
            {[
              { id: 'gallery', label: '濾鏡收藏館 (47)' },
              { id: 'standard', label: '標準濾鏡 (32)' },
              { id: 'liquify', label: '液化 (Liquify)' },
              { id: 'vanishing', label: '消失點透視' },
              { id: 'warp', label: '網格/操控變形' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  tab === t.id ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setActiveModal('none')}
            aria-label="關閉濾鏡視窗"
            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Split Content */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* Left Preview Stage */}
          <div className="flex-1 bg-[#121215] p-4 flex flex-col items-center justify-center gap-3 overflow-hidden">
            <canvas
              ref={previewCanvasRef}
              width={480}
              height={340}
              onPointerDown={handleLiquifyPointerDown}
              onPointerMove={handleLiquifyPointerMove}
              onPointerUp={() => {
                draggingRef.current = null;
              }}
              className={`max-w-full max-h-[60vh] rounded-lg border border-zinc-700 shadow-lg bg-zinc-900 ${
                tab === 'liquify' ? 'cursor-crosshair touch-none' : ''
              }`}
            />
            <div className="text-xs text-zinc-400 flex items-center gap-3">
              {tab === 'liquify' ? (
                <>
                  <span>在預覽畫布上直接拖曳筆刷執行即時像素液化變形</span>
                  <button
                    type="button"
                    onClick={handleResetLiquify}
                    className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>重置影像</span>
                  </button>
                </>
              ) : tab === 'vanishing' ? (
                <span>調整透視傾角與俯仰軸，即時預覽透視平面網格貼圖</span>
              ) : tab === 'warp' ? (
                <span>拖動彎曲強度與操控圖釘偏移，建立有機網格變形</span>
              ) : (
                <span>即時非破壞性預覽：{selectedEntry.label}</span>
              )}
            </div>
          </div>

          {/* Right Controls / Catalog */}
          <div className="w-full md:w-80 bg-[#1F1F24] border-l border-zinc-800 flex flex-col min-h-0">
            {(tab === 'gallery' || tab === 'standard') && (
              <>
                <div className="p-3 border-b border-zinc-800">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="搜尋濾鏡名稱..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-md bg-[#18181B] border border-zinc-700 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                  {groupedCatalog.map(([group, entries]) => (
                    <div key={group}>
                      <div className="text-[11px] font-semibold text-zinc-400 mb-1.5">{group}</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {entries.map((entry) => {
                          const active = selectedEntry.key === entry.key;
                          return (
                            <button
                              key={entry.key}
                              type="button"
                              onClick={() => handleSelectEntry(entry)}
                              className={`px-2 py-1.5 rounded-md text-left text-xs border transition-colors truncate ${
                                active
                                  ? 'bg-blue-600/20 border-blue-500 text-blue-200 font-medium'
                                  : 'bg-[#18181B] border-zinc-800 text-zinc-300 hover:border-zinc-700'
                              }`}
                            >
                              {entry.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Selected Filter Parameters */}
                <div className="p-3 border-t border-zinc-800 bg-[#18181B] space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                    <Sliders className="w-3.5 h-3.5 text-blue-400" />
                    <span>參數微調：{selectedEntry.label}</span>
                  </div>
                  {Object.entries(params).map(([k, val]) => (
                    <div key={k} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[11px] text-zinc-400">
                        <span>{k}</span>
                        <span className="font-mono-tabular text-zinc-200">{String(val)}</span>
                      </div>
                      {typeof val === 'number' ? (
                        <input
                          type="range"
                          min={k === 'angle' ? -180 : 1}
                          max={k === 'angle' ? 180 : k === 'threshold' ? 255 : 100}
                          value={val}
                          onChange={(e) => setParams({ ...params, [k]: Number(e.target.value) })}
                          className="w-full h-1.5 accent-blue-500"
                        />
                      ) : typeof val === 'string' && val.startsWith('#') ? (
                        <input
                          type="color"
                          value={val}
                          onChange={(e) => setParams({ ...params, [k]: e.target.value })}
                          className="w-full h-6 rounded bg-transparent cursor-pointer"
                        />
                      ) : null}
                    </div>
                  ))}
                </div>
              </>
            )}

            {tab === 'liquify' && (
              <div className="p-4 space-y-4">
                <div>
                  <h3 className="text-xs font-semibold text-zinc-200 mb-2 flex items-center gap-1.5">
                    <Wand2 className="w-3.5 h-3.5 text-blue-400" />
                    <span>液化變形筆刷</span>
                  </h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {LIQUIFY_TOOLS.map((tool) => (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => setLiquifyMode(tool.id)}
                        className={`px-2.5 py-2 rounded-md text-xs border transition-colors ${
                          liquifyMode === tool.id
                            ? 'bg-blue-600/20 border-blue-500 text-blue-200 font-medium'
                            : 'bg-[#18181B] border-zinc-800 text-zinc-300 hover:border-zinc-700'
                        }`}
                      >
                        {tool.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-zinc-300 mb-1">
                    <span>筆刷半徑</span>
                    <span className="font-mono-tabular">{liquifyRadius} px</span>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={110}
                    value={liquifyRadius}
                    onChange={(e) => setLiquifyRadius(Number(e.target.value))}
                    className="w-full accent-blue-500"
                  />
                </div>
              </div>
            )}

            {tab === 'vanishing' && (
              <div className="p-4 space-y-4">
                <h3 className="text-xs font-semibold text-zinc-200">消失點透視平面設定</h3>
                <div>
                  <div className="flex justify-between text-xs text-zinc-300 mb-1">
                    <span>水平透視傾斜</span>
                    <span className="font-mono-tabular">{vpTilt}°</span>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    value={vpTilt}
                    onChange={(e) => setVpTilt(Number(e.target.value))}
                    className="w-full accent-blue-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-zinc-300 mb-1">
                    <span>垂直俯仰角</span>
                    <span className="font-mono-tabular">{vpPitch}°</span>
                  </div>
                  <input
                    type="range"
                    min={-35}
                    max={35}
                    value={vpPitch}
                    onChange={(e) => setVpPitch(Number(e.target.value))}
                    className="w-full accent-blue-500"
                  />
                </div>
              </div>
            )}

            {tab === 'warp' && (
              <div className="p-4 space-y-4">
                <h3 className="text-xs font-semibold text-zinc-200">網格與操控變形圖釘</h3>
                <div>
                  <div className="flex justify-between text-xs text-zinc-300 mb-1">
                    <span>中央網格彎曲幅度</span>
                    <span className="font-mono-tabular">{meshBend} px</span>
                  </div>
                  <input
                    type="range"
                    min={-60}
                    max={60}
                    value={meshBend}
                    onChange={(e) => setMeshBend(Number(e.target.value))}
                    className="w-full accent-blue-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-zinc-300 mb-1">
                    <span>操控變形圖釘偏移</span>
                    <span className="font-mono-tabular">{puppetPinOffset} px</span>
                  </div>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    value={puppetPinOffset}
                    onChange={(e) => setPuppetPinOffset(Number(e.target.value))}
                    className="w-full accent-blue-500"
                  />
                </div>
              </div>
            )}

            {/* Modal Footer Actions */}
            <div className="mt-auto p-3 border-t border-zinc-800 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveModal('none')}
                className="flex-1 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleCommit}
                className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>套用至圖層</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
