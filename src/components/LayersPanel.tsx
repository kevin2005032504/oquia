import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Folder,
  Image as ImageIcon,
  Layers,
  Lock,
  LockOpen,
  PenTool,
  Plus,
  Scissors,
  SlidersHorizontal,
  Spline,
  Square,
  Trash2,
  Type,
} from 'lucide-react';
import { BLEND_MODES, type BlendMode, type LayerType } from '../types/studio';
import { useStudioStore } from '../store/useStudioStore';

export const LayersPanel: React.FC = () => {
  const documents = useStudioStore((s) => s.documents);
  const activeDocId = useStudioStore((s) => s.activeDocId);
  const setActiveLayerId = useStudioStore((s) => s.setActiveLayerId);
  const addLayer = useStudioStore((s) => s.addLayer);
  const deleteLayer = useStudioStore((s) => s.deleteLayer);
  const duplicateLayer = useStudioStore((s) => s.duplicateLayer);
  const reorderLayer = useStudioStore((s) => s.reorderLayer);
  const updateLayer = useStudioStore((s) => s.updateLayer);

  const doc = documents.find((d) => d.id === activeDocId) || documents[0];
  const activeLayer = doc.layers.find((l) => l.id === doc.activeLayerId) || doc.layers[0];
  const displayLayers = [...doc.layers].reverse();

  const iconForType = (type: LayerType) => {
    switch (type) {
      case 'vector':
        return <PenTool className="w-3.5 h-3.5 text-blue-400" />;
      case 'vector-lineart':
        return <Spline className="w-3.5 h-3.5 text-emerald-400" />;
      case 'text':
        return <Type className="w-3.5 h-3.5 text-amber-400" />;
      case 'adjustment':
        return <SlidersHorizontal className="w-3.5 h-3.5 text-purple-400" />;
      case 'group':
        return <Folder className="w-3.5 h-3.5 text-zinc-400" />;
      default:
        return <ImageIcon className="w-3.5 h-3.5 text-zinc-300" />;
    }
  };

  return (
    <div className="p-2.5 border-b border-zinc-800 space-y-2 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-blue-400" />
          <span>圖層 ({doc.layers.length})</span>
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => addLayer('raster')}
            title="新增點陣圖層"
            aria-label="新增點陣圖層"
            className="p-1 rounded bg-[#18181B] border border-zinc-700 text-zinc-200 hover:bg-zinc-700"
          >
            <Plus className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => addLayer('vector')}
            title="新增向量圖層"
            aria-label="新增向量圖層"
            className="p-1 rounded bg-[#18181B] border border-zinc-700 text-blue-400 hover:bg-zinc-700"
          >
            <PenTool className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => addLayer('vector-lineart')}
            title="新增向量線稿圖層"
            aria-label="新增向量線稿圖層"
            className="p-1 rounded bg-[#18181B] border border-zinc-700 text-emerald-400 hover:bg-zinc-700"
          >
            <Spline className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => addLayer('adjustment')}
            title="新增調整圖層"
            aria-label="新增調整圖層"
            className="p-1 rounded bg-[#18181B] border border-zinc-700 text-purple-400 hover:bg-zinc-700"
          >
            <SlidersHorizontal className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Active Layer Blend Mode (25 standard modes) + Opacity */}
      {activeLayer && (
        <div className="flex items-center gap-2">
          <select
            value={activeLayer.blendMode}
            onChange={(e) =>
              updateLayer(activeLayer.id, { blendMode: e.target.value as BlendMode }, '變更混合模式')
            }
            aria-label="圖層混合模式"
            className="flex-1 bg-[#18181B] border border-zinc-700 rounded px-1.5 py-1 text-[11px] text-zinc-200 min-w-0"
          >
            {BLEND_MODES.map((bm) => (
              <option key={bm.value} value={bm.value}>
                {bm.label}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1 shrink-0 text-[11px] text-zinc-400">
            <span>不透明</span>
            <input
              type="range"
              min={0}
              max={100}
              value={activeLayer.opacity}
              onChange={(e) => updateLayer(activeLayer.id, { opacity: Number(e.target.value) })}
              className="w-14 accent-blue-500"
            />
            <span className="font-mono-tabular text-zinc-200 w-7">{activeLayer.opacity}%</span>
          </label>
        </div>
      )}

      {/* Layer Stack List */}
      <div className="max-h-44 overflow-y-auto studio-scroll space-y-1">
        {displayLayers.map((layer) => {
          const isSelected = layer.id === doc.activeLayerId;
          return (
            <div
              key={layer.id}
              onClick={() => setActiveLayerId(layer.id)}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded border cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-blue-600/20 border-blue-500/60 text-zinc-100'
                  : 'bg-[#18181B] border-zinc-800/80 text-zinc-300 hover:bg-zinc-800/70'
              }`}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  updateLayer(layer.id, { visible: !layer.visible });
                }}
                aria-label={`切換 ${layer.name} 顯示`}
                className="text-zinc-400 hover:text-zinc-100"
              >
                {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-zinc-600" />}
              </button>

              {layer.clippingMask && <span className="text-amber-400 text-[10px]" title="剪裁遮色片">↳</span>}
              {iconForType(layer.type)}

              <span className="flex-1 truncate text-[11px] font-medium">
                {layer.name}
                {layer.fxStack.length > 0 && (
                  <span className="ml-1 text-[10px] text-amber-400 font-mono-tabular">
                    FX·{layer.fxStack.filter((f) => f.enabled).length}
                  </span>
                )}
              </span>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  updateLayer(layer.id, { locked: !layer.locked });
                }}
                aria-label={`鎖定 ${layer.name}`}
                className="text-zinc-500 hover:text-zinc-200"
              >
                {layer.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <LockOpen className="w-3 h-3" />}
              </button>
            </div>
          );
        })}
      </div>

      {/* Active Layer Action Strip */}
      {activeLayer && (
        <div className="flex items-center justify-between pt-1 text-[11px]">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateLayer(activeLayer.id, { clippingMask: !activeLayer.clippingMask }, '切換剪裁遮色片')}
              title="剪裁遮色片 (Clipping Mask)"
              className={`px-1.5 py-1 rounded border flex items-center gap-1 ${
                activeLayer.clippingMask
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                  : 'bg-[#18181B] border-zinc-700 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Scissors className="w-3 h-3" />
              <span>剪裁</span>
            </button>
            <button
              type="button"
              onClick={() =>
                updateLayer(
                  activeLayer.id,
                  { hasLayerMask: !activeLayer.hasLayerMask, layerMaskEnabled: !activeLayer.hasLayerMask },
                  '切換圖層遮色片'
                )
              }
              title="圖層遮色片 (Layer Mask)"
              className={`px-1.5 py-1 rounded border flex items-center gap-1 ${
                activeLayer.hasLayerMask
                  ? 'bg-blue-500/20 border-blue-500/40 text-blue-300'
                  : 'bg-[#18181B] border-zinc-700 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Square className="w-3 h-3" />
              <span>遮色片</span>
            </button>
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => reorderLayer(activeLayer.id, 'up')} aria-label="圖層上移" className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100">
              <ArrowUp className="w-3 h-3" />
            </button>
            <button type="button" onClick={() => reorderLayer(activeLayer.id, 'down')} aria-label="圖層下移" className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100">
              <ArrowDown className="w-3 h-3" />
            </button>
            <button type="button" onClick={() => duplicateLayer(activeLayer.id)} aria-label="複製圖層" className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100">
              <Copy className="w-3 h-3" />
            </button>
            <button type="button" onClick={() => deleteLayer(activeLayer.id)} aria-label="刪除圖層" className="p-1 rounded hover:bg-red-900/50 text-zinc-400 hover:text-red-400">
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
