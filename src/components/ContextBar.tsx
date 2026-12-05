import React from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  Combine,
  Eraser,
  PaintBucket,
  Plus,
  Redo2,
  Scissors,
  Sparkles,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import { getCompositeCanvas, getLiveSelectionMask, setLiveSelectionMask } from '../core/canvasBridge';
import { fillMaskWithColor } from '../core/selectionEngine';
import { alignVectorShapes, runPathfinderOperation, traceBitmapToVectors } from '../core/vectorEngine';
import {
  runGenerativeFillInSelection,
  runLineartAutoColorize,
  runSmartBackgroundRemoval,
} from '../core/aiEngine';

export const ContextBar: React.FC = () => {
  const persona = useStudioStore((s) => s.persona);
  const activeTool = useStudioStore((s) => s.activeTool);
  const documents = useStudioStore((s) => s.documents);
  const activeDocId = useStudioStore((s) => s.activeDocId);
  const setActiveDocId = useStudioStore((s) => s.setActiveDocId);
  const closeDocument = useStudioStore((s) => s.closeDocument);
  const setActiveModal = useStudioStore((s) => s.setActiveModal);
  const brush = useStudioStore((s) => s.brush);
  const updateBrush = useStudioStore((s) => s.updateBrush);
  const selection = useStudioStore((s) => s.selection);
  const updateSelection = useStudioStore((s) => s.updateSelection);
  const foregroundColor = useStudioStore((s) => s.foregroundColor);
  const masterStyleDNA = useStudioStore((s) => s.masterStyleDNA);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const addLayer = useStudioStore((s) => s.addLayer);
  const updateLayerRaster = useStudioStore((s) => s.updateLayerRaster);
  const replaceVectorShapesOnLayer = useStudioStore((s) => s.replaceVectorShapesOnLayer);
  const showToast = useStudioStore((s) => s.showToast);

  const activeDoc = documents.find((d) => d.id === activeDocId) || documents[0];
  const activeLayer = activeDoc.layers.find((l) => l.id === activeDoc.activeLayerId) || activeDoc.layers[0];

  const handleFillSelectionWithColor = (hex: string) => {
    const live = getLiveSelectionMask();
    const composite = getCompositeCanvas();
    if (!live.mask || !composite) {
      showToast('請先使用魔術棒 (W) 點擊畫布建立選區');
      return;
    }
    const c = document.createElement('canvas');
    c.width = activeDoc.width;
    c.height = activeDoc.height;
    const ctx = c.getContext('2d')!;
    const drawAfter = () => {
      const img = ctx.getImageData(0, 0, c.width, c.height);
      fillMaskWithColor(img.data, live.mask!, hex, brush.opacity / 100);
      ctx.putImageData(img, 0, 0);
      if (activeLayer.type === 'raster') {
        updateLayerRaster(activeLayer.id, c.toDataURL('image/png'), `選區填色 ${hex}`);
      } else {
        addLayer('raster', `選區填色 (${hex})`, c.toDataURL('image/png'));
      }
      showToast(`已將選區填滿 ${hex}`);
    };
    if (activeLayer.type === 'raster' && activeLayer.rasterDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, c.width, c.height);
        drawAfter();
      };
      img.src = activeLayer.rasterDataUrl;
    } else {
      drawAfter();
    }
  };

  const handlePathfinder = (op: 'unite' | 'subtract' | 'intersect' | 'exclude' | 'divide') => {
    const vecLayer = activeDoc.layers.find((l) => l.vectorShapes.length >= 2);
    if (!vecLayer) {
      showToast('目前圖層至少需要 2 個向量形狀才能執行路徑管理員運算');
      return;
    }
    const len = vecLayer.vectorShapes.length;
    const res = runPathfinderOperation(vecLayer.vectorShapes[len - 2], vecLayer.vectorShapes[len - 1], op);
    if (res) {
      const next = [...vecLayer.vectorShapes.slice(0, len - 2), res];
      replaceVectorShapesOnLayer(vecLayer.id, next, `路徑管理員 (${op})`);
      showToast(`已完成路徑管理員運算：${op}`);
    }
  };

  const handleImageTrace = (mode: 'bw-lineart' | 'high-color' | 'style-dna') => {
    const comp = getCompositeCanvas();
    if (!comp) return;
    const ctx = comp.getContext('2d');
    if (!ctx) return;
    const img = ctx.getImageData(0, 0, comp.width, comp.height);
    const shapes = traceBitmapToVectors(
      img.data,
      comp.width,
      comp.height,
      mode,
      masterStyleDNA?.fullPalette
    );
    const newId = addLayer('vector', `向量描圖 (${mode})`);
    replaceVectorShapesOnLayer(newId, shapes, `點陣轉向量描圖 (${shapes.length} 路徑)`);
    showToast(`描圖完成：已產生 ${shapes.length} 個可編輯向量路徑`);
  };

  const handleAlign = (mode: 'left' | 'center-h' | 'right' | 'center-v') => {
    const vecLayer = activeDoc.layers.find((l) => l.id === activeDoc.activeLayerId && l.vectorShapes.length > 0)
      || activeDoc.layers.find((l) => l.vectorShapes.length > 0);
    if (!vecLayer) {
      showToast('找不到可對齊的向量圖形');
      return;
    }
    const aligned = alignVectorShapes(vecLayer.vectorShapes, mode, activeDoc.width, activeDoc.height);
    replaceVectorShapesOnLayer(vecLayer.id, aligned, '物件對齊');
  };

  const handleSmartBgRemove = () => {
    const comp = getCompositeCanvas();
    if (!comp) return;
    const result = runSmartBackgroundRemoval(comp);
    addLayer('raster', 'AI 智慧去背結果', result);
    showToast('已完成智慧去背並建立獨立圖層');
  };

  const handleGenerativeFill = () => {
    const result = runGenerativeFillInSelection(
      activeDoc.width,
      activeDoc.height,
      selection.bounds,
      '風格化局部重繪',
      masterStyleDNA
    );
    addLayer('raster', 'AI 生成式填色層', result);
    showToast('已依據 MasterStyleDNA 完成局部生成式填色');
  };

  const handleAutoColorize = () => {
    const comp = getCompositeCanvas();
    if (!comp) return;
    const result = runLineartAutoColorize(comp, masterStyleDNA);
    addLayer('raster', 'AI 線稿自動上色', result);
    showToast('已鎖定 StyleDNA 色票完成線稿自動上色');
  };

  const isBrushLike = [
    'brush',
    'watercolor-brush',
    'oil-brush',
    'dual-brush',
    'eraser',
    'eraser-intersection',
    'smudge',
    'clone-stamp',
    'spot-heal',
    'dodge-burn',
    'screentone',
    'pencil-vector',
  ].includes(activeTool);

  return (
    <div className="bg-[#222226] border-b border-zinc-800 shrink-0 z-30">
      {/* Document Tabs Row */}
      <div className="h-8 px-2 flex items-center justify-between border-b border-zinc-800/80 bg-[#1B1B1F]">
        <div className="flex items-center gap-1 overflow-x-auto">
          {documents.map((doc) => {
            const active = doc.id === activeDocId;
            return (
              <div
                key={doc.id}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-t text-xs transition-colors shrink-0 ${
                  active
                    ? 'bg-[#27272A] text-zinc-100 border-t border-x border-zinc-700 font-medium'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveDocId(doc.id)}
                  className="whitespace-nowrap"
                >
                  {doc.name}
                </button>
                <span className="text-[10px] text-zinc-500 font-mono-tabular">
                  {doc.width}×{doc.height} · {doc.dpi}DPI · {doc.colorMode}
                </span>
                {documents.length > 1 && (
                  <button
                    type="button"
                    onClick={() => closeDocument(doc.id)}
                    aria-label={`關閉 ${doc.name}`}
                    className="p-0.5 hover:bg-zinc-700 rounded text-zinc-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => setActiveModal('new-doc')}
            title="新建文件分頁"
            aria-label="新建文件"
            className="p-1 rounded text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={undo}
            title="復原 (Ctrl+Z)"
            aria-label="復原"
            className="p-1 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            title="重做 (Ctrl+Shift+Z)"
            aria-label="重做"
            className="p-1 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Dynamic Tool Context Parameters Row */}
      <div className="h-9 px-3 flex items-center gap-3 overflow-x-auto text-xs text-zinc-300">
        {isBrushLike && (
          <>
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-zinc-400">大小</span>
              <input
                type="range"
                min={1}
                max={160}
                value={brush.size}
                onChange={(e) => updateBrush({ size: Number(e.target.value) })}
                className="w-20 accent-blue-500"
              />
              <span className="font-mono-tabular w-8 text-zinc-200">{brush.size}px</span>
            </label>

            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-zinc-400">不透明度</span>
              <input
                type="range"
                min={5}
                max={100}
                value={brush.opacity}
                onChange={(e) => updateBrush({ opacity: Number(e.target.value) })}
                className="w-16 accent-blue-500"
              />
              <span className="font-mono-tabular w-8">{brush.opacity}%</span>
            </label>

            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-zinc-400">抖動修正</span>
              <input
                type="range"
                min={0}
                max={100}
                value={brush.stabilizer}
                onChange={(e) => updateBrush({ stabilizer: Number(e.target.value) })}
                className="w-16 accent-blue-500"
              />
              <span className="font-mono-tabular w-7">{brush.stabilizer}</span>
            </label>

            <label className="flex items-center gap-1 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={brush.drawInsideBoundary}
                onChange={(e) => updateBrush({ drawInsideBoundary: e.target.checked })}
                className="accent-blue-500"
              />
              <span>邊界內繪製</span>
            </label>

            {activeTool === 'eraser-intersection' && (
              <span className="text-amber-300 flex items-center gap-1 whitespace-nowrap">
                <Eraser className="w-3.5 h-3.5" />
                已啟用「擦除至交點」模式
              </span>
            )}
          </>
        )}

        {(activeTool === 'magic-wand' || activeTool === 'paint-bucket') && (
          <>
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-zinc-400">容差</span>
              <input
                type="range"
                min={0}
                max={100}
                value={selection.tolerance}
                onChange={(e) => updateSelection({ tolerance: Number(e.target.value) })}
                className="w-20 accent-blue-500"
              />
              <span className="font-mono-tabular w-6">{selection.tolerance}</span>
            </label>

            <label className="flex items-center gap-1 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={selection.contiguous}
                onChange={(e) => updateSelection({ contiguous: e.target.checked })}
                className="accent-blue-500"
              />
              <span>連續相鄰</span>
            </label>

            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-zinc-400">缺口封閉</span>
              <input
                type="range"
                min={0}
                max={8}
                value={brush.gapClosing}
                onChange={(e) => updateBrush({ gapClosing: Number(e.target.value) })}
                className="w-14 accent-blue-500"
              />
              <span className="font-mono-tabular">{brush.gapClosing}px</span>
            </label>

            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-zinc-400">羽化</span>
              <input
                type="range"
                min={0}
                max={12}
                value={selection.feather}
                onChange={(e) => updateSelection({ feather: Number(e.target.value) })}
                className="w-14 accent-blue-500"
              />
              <span className="font-mono-tabular">{selection.feather}px</span>
            </label>

            <select
              value={selection.mode}
              onChange={(e) => updateSelection({ mode: e.target.value as 'replace' | 'add' | 'subtract' })}
              aria-label="選取模式"
              className="bg-[#27272A] border border-zinc-700 rounded px-1.5 py-0.5 text-xs"
            >
              <option value="replace">新選區</option>
              <option value="add">加選 (+)</option>
              <option value="subtract">減選 (-)</option>
            </select>

            <button
              type="button"
              onClick={() => handleFillSelectionWithColor(foregroundColor)}
              className="flex items-center gap-1 px-2 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white whitespace-nowrap"
            >
              <PaintBucket className="w-3 h-3" />
              <span>填入目前色票</span>
            </button>

            {selection.active && (
              <button
                type="button"
                onClick={() => {
                  setLiveSelectionMask(null);
                  updateSelection({ active: false, bounds: null, pixelCount: 0 });
                }}
                className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 whitespace-nowrap"
              >
                取消選取 ({selection.pixelCount}px)
              </button>
            )}
          </>
        )}

        {persona === 'vector' && (
          <div className="flex items-center gap-1.5 border-l border-zinc-700 pl-3 whitespace-nowrap">
            <span className="text-zinc-400 flex items-center gap-1">
              <Combine className="w-3.5 h-3.5" /> 路徑管理員:
            </span>
            {(['unite', 'subtract', 'intersect', 'exclude', 'divide'] as const).map((op) => (
              <button
                key={op}
                type="button"
                onClick={() => handlePathfinder(op)}
                className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
              >
                {op === 'unite' ? '聯集' : op === 'subtract' ? '減去' : op === 'intersect' ? '交集' : op === 'exclude' ? '差集' : '分割'}
              </button>
            ))}
            <span className="text-zinc-500 mx-1">|</span>
            <button
              type="button"
              onClick={() => handleImageTrace('style-dna')}
              className="px-2 py-0.5 rounded bg-blue-600/20 border border-blue-500/40 text-blue-300 hover:bg-blue-600/30"
            >
              StyleDNA 向量描圖
            </button>
            <button type="button" onClick={() => handleAlign('left')} aria-label="靠左對齊" className="p-1 hover:bg-zinc-700 rounded">
              <AlignLeft className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => handleAlign('center-h')} aria-label="水平置中" className="p-1 hover:bg-zinc-700 rounded">
              <AlignCenterHorizontal className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => handleAlign('right')} aria-label="靠右對齊" className="p-1 hover:bg-zinc-700 rounded">
              <AlignRight className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => handleAlign('center-v')} aria-label="垂直置中" className="p-1 hover:bg-zinc-700 rounded">
              <AlignCenterVertical className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {(persona === 'photo' || persona === 'illustration') && (
          <div className="flex items-center gap-1.5 border-l border-zinc-700 pl-3 whitespace-nowrap ml-auto">
            <button
              type="button"
              onClick={() => setActiveModal('filter-gallery')}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-100"
            >
              <Wand2 className="w-3 h-3 text-blue-400" />
              <span>PS 濾鏡收藏館 (47)</span>
            </button>
            <button
              type="button"
              onClick={handleSmartBgRemove}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
            >
              <Scissors className="w-3 h-3 text-amber-400" />
              <span>AI 去背</span>
            </button>
            <button
              type="button"
              onClick={handleGenerativeFill}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
            >
              <Sparkles className="w-3 h-3 text-blue-400" />
              <span>生成式填色</span>
            </button>
            <button
              type="button"
              onClick={handleAutoColorize}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
            >
              <PaintBucket className="w-3 h-3 text-emerald-400" />
              <span>線稿自動上色</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
