import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Box,
  Code2,
  Eye,
  EyeOff,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import type { FXStackItem, PBRMaterialPreset, ThreeDMode, WarpPresetId } from '../types/studio';
import { useStudioStore } from '../store/useStudioStore';
import { PS_LAYER_STYLES, PS_STANDARD_FILTERS } from '../core/fxPipeline';
import { WARP_PRESETS } from '../core/vectorEngine';

export const AppearanceFXPanel: React.FC = () => {
  const documents = useStudioStore((s) => s.documents);
  const activeDocId = useStudioStore((s) => s.activeDocId);
  const addFXToLayer = useStudioStore((s) => s.addFXToLayer);
  const updateFXOnLayer = useStudioStore((s) => s.updateFXOnLayer);
  const removeFXFromLayer = useStudioStore((s) => s.removeFXFromLayer);
  const reorderFXOnLayer = useStudioStore((s) => s.reorderFXOnLayer);
  const setActiveModal = useStudioStore((s) => s.setActiveModal);
  const foregroundColor = useStudioStore((s) => s.foregroundColor);

  const doc = documents.find((d) => d.id === activeDocId) || documents[0];
  const activeLayer = doc.layers.find((l) => l.id === doc.activeLayerId) || doc.layers[0];

  const [menuCategory, setMenuCategory] = useState<'none' | 'ps-style' | 'ps-filter' | 'ai-vector' | 'ai-3d' | 'ai-warp' | 'svg'>('none');
  const [svgXmlDraft, setSvgXmlDraft] = useState('<feGaussianBlur stdDeviation="2" />');

  const pushFX = (
    category: FXStackItem['category'],
    effectKey: string,
    label: string,
    params: Record<string, number | string | boolean>
  ) => {
    addFXToLayer(activeLayer.id, {
      id: `fx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      category,
      effectKey,
      label,
      enabled: true,
      opacity: 100,
      params,
    });
    setMenuCategory('none');
  };

  return (
    <div className="p-2.5 space-y-2.5 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>外觀與特效堆疊 (FX)</span>
        </span>
        <button
          type="button"
          onClick={() => setActiveModal('filter-gallery')}
          className="px-2 py-0.5 rounded bg-blue-600/20 border border-blue-500/40 text-blue-300 hover:bg-blue-600/30 text-[11px]"
        >
          濾鏡收藏館 (47)
        </button>
      </div>

      {/* Add FX Category Buttons */}
      <div className="grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => setMenuCategory(menuCategory === 'ps-style' ? 'none' : 'ps-style')}
          className={`px-2 py-1.5 rounded border text-[11px] flex items-center justify-center gap-1 ${
            menuCategory === 'ps-style' ? 'bg-blue-600 text-white border-blue-500' : 'bg-[#18181B] border-zinc-700 text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          <Plus className="w-3 h-3" />
          <span>PS 樣式</span>
        </button>
        <button
          type="button"
          onClick={() => setMenuCategory(menuCategory === 'ps-filter' ? 'none' : 'ps-filter')}
          className={`px-2 py-1.5 rounded border text-[11px] flex items-center justify-center gap-1 ${
            menuCategory === 'ps-filter' ? 'bg-blue-600 text-white border-blue-500' : 'bg-[#18181B] border-zinc-700 text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          <Wand2 className="w-3 h-3" />
          <span>PS 濾鏡</span>
        </button>
        <button
          type="button"
          onClick={() => setMenuCategory(menuCategory === 'ai-3d' ? 'none' : 'ai-3d')}
          className={`px-2 py-1.5 rounded border text-[11px] flex items-center justify-center gap-1 ${
            menuCategory === 'ai-3d' ? 'bg-blue-600 text-white border-blue-500' : 'bg-[#18181B] border-zinc-700 text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          <Box className="w-3 h-3" />
          <span>3D 材質</span>
        </button>
        <button
          type="button"
          onClick={() => setMenuCategory(menuCategory === 'ai-warp' ? 'none' : 'ai-warp')}
          className={`px-2 py-1.5 rounded border text-[11px] ${
            menuCategory === 'ai-warp' ? 'bg-blue-600 text-white border-blue-500' : 'bg-[#18181B] border-zinc-700 text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          AI 15 彎曲
        </button>
        <button
          type="button"
          onClick={() => setMenuCategory(menuCategory === 'ai-vector' ? 'none' : 'ai-vector')}
          className={`px-2 py-1.5 rounded border text-[11px] ${
            menuCategory === 'ai-vector' ? 'bg-blue-600 text-white border-blue-500' : 'bg-[#18181B] border-zinc-700 text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          AI 扭曲/風格
        </button>
        <button
          type="button"
          onClick={() => setMenuCategory(menuCategory === 'svg' ? 'none' : 'svg')}
          className={`px-2 py-1.5 rounded border text-[11px] flex items-center justify-center gap-1 ${
            menuCategory === 'svg' ? 'bg-blue-600 text-white border-blue-500' : 'bg-[#18181B] border-zinc-700 text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          <Code2 className="w-3 h-3" />
          <span>SVG XML</span>
        </button>
      </div>

      {/* Category Picker Drawers */}
      {menuCategory === 'ps-style' && (
        <div className="bg-[#18181B] border border-zinc-700 rounded-md p-2 max-h-44 overflow-y-auto studio-scroll space-y-1">
          <div className="text-[10px] text-zinc-400 mb-1">Photoshop 10 種非破壞性圖層樣式</div>
          {PS_LAYER_STYLES.map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => pushFX(st.category, st.key, st.label, { ...st.defaultParams })}
              className="w-full text-left px-2 py-1 rounded hover:bg-zinc-800 text-zinc-200 text-[11px]"
            >
              {st.label}
            </button>
          ))}
        </div>
      )}

      {menuCategory === 'ps-filter' && (
        <div className="bg-[#18181B] border border-zinc-700 rounded-md p-2 max-h-48 overflow-y-auto studio-scroll space-y-1">
          <div className="text-[10px] text-zinc-400 mb-1">PS 標準功能濾鏡（模糊 10 / 扭曲像素 13 / 演算 9）</div>
          {PS_STANDARD_FILTERS.map((fl) => (
            <button
              key={fl.key}
              type="button"
              onClick={() => pushFX(fl.category, fl.key, fl.label, { ...fl.defaultParams })}
              className="w-full text-left px-2 py-1 rounded hover:bg-zinc-800 text-zinc-200 text-[11px] flex justify-between"
            >
              <span>{fl.label}</span>
              <span className="text-[10px] text-zinc-500">{fl.group.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      )}

      {menuCategory === 'ai-3d' && (
        <div className="bg-[#18181B] border border-zinc-700 rounded-md p-2 space-y-1.5">
          <div className="text-[10px] text-zinc-400">Three.js PBR 3D 與材質引擎</div>
          <div className="grid grid-cols-2 gap-1">
            {(
              [
                ['extrude', '突出與斜角 (Extrude)'],
                ['revolve', '迴轉立體 (Revolve)'],
                ['inflate', '膨脹造型 (Inflate)'],
                ['rotate', '3D 旋轉立體 (Rotate)'],
              ] as [ThreeDMode, string][]
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() =>
                  pushFX('ai-3d', `3d-${mode}`, `3D ${label}`, {
                    mode,
                    material: 'metal',
                    color: foregroundColor,
                    depth: 36,
                    bevel: 18,
                    rotX: 22,
                    rotY: 34,
                    lightAngle: 45,
                    ambient: 0.6,
                  })
                }
                className="px-2 py-1.5 rounded bg-zinc-800 hover:bg-blue-600/40 text-zinc-200 text-[11px]"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {menuCategory === 'ai-warp' && (
        <div className="bg-[#18181B] border border-zinc-700 rounded-md p-2 max-h-48 overflow-y-auto studio-scroll grid grid-cols-2 gap-1">
          {WARP_PRESETS.map((wp) => (
            <button
              key={wp.id}
              type="button"
              onClick={() =>
                pushFX('ai-warp', `warp-${wp.id}`, `彎曲：${wp.label}`, {
                  preset: wp.id,
                  bend: 40,
                  horizontal: true,
                  hDistort: 0,
                  vDistort: 0,
                })
              }
              className="text-left px-2 py-1 rounded bg-zinc-800/80 hover:bg-blue-600/30 text-zinc-200 text-[11px] truncate"
            >
              {wp.label}
            </button>
          ))}
        </div>
      )}

      {menuCategory === 'ai-vector' && (
        <div className="bg-[#18181B] border border-zinc-700 rounded-md p-2 grid grid-cols-2 gap-1 text-[11px]">
          <button type="button" onClick={() => pushFX('ai-distort-transform', 'transform', '變形重複 (Transform)', { copies: 4, moveX: 16, moveY: 8, scale: 92, rotate: 12 })} className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-left">變形 (複本重複)</button>
          <button type="button" onClick={() => pushFX('ai-distort-transform', 'zigzag', '之字形 (Zig Zag)', { size: 10, ridges: 4 })} className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-left">之字形 (Zig Zag)</button>
          <button type="button" onClick={() => pushFX('ai-distort-transform', 'roughen', '粗糙化 (Roughen)', { size: 8 })} className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-left">粗糙化 (Roughen)</button>
          <button type="button" onClick={() => pushFX('ai-distort-transform', 'pucker-bloat', '縮攏與膨脹', { amount: 28 })} className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-left">縮攏與膨脹</button>
          <button type="button" onClick={() => pushFX('ai-distort-transform', 'free-distort', '自由扭曲', { skewX: 18, skewY: 6 })} className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-left">自由扭曲 / 調整</button>
          <button type="button" onClick={() => pushFX('ai-path', 'offset-path', '位移路徑 (Offset)', { offset: 12 })} className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-left">位移路徑</button>
          <button type="button" onClick={() => pushFX('ai-stylize', 'round-corners', '圓角 (Round Corners)', { radius: 16 })} className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-left">圓角 (Round)</button>
          <button type="button" onClick={() => pushFX('ai-stylize', 'scribble', '手繪排線 (Scribble)', { spacing: 7 })} className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-left">塗抹排線 (Scribble)</button>
          <button type="button" onClick={() => pushFX('ai-convert-shape', 'convert-shape', '動態轉為圓角矩形', { shape: 'rounded-rect', padding: 14 })} className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-left col-span-2">轉換為形狀（矩形 / 圓角 / 橢圓）</button>
        </div>
      )}

      {menuCategory === 'svg' && (
        <div className="bg-[#18181B] border border-zinc-700 rounded-md p-2 space-y-1.5">
          <div className="text-[10px] text-zinc-400">自訂 XML SVG 濾鏡（即時渲染）</div>
          <textarea
            rows={3}
            value={svgXmlDraft}
            onChange={(e) => setSvgXmlDraft(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 rounded p-1.5 font-mono-tabular text-[10px] text-zinc-200"
          />
          <button
            type="button"
            onClick={() => pushFX('svg-filter', 'custom-svg', '自訂 SVG XML 濾鏡', { xml: svgXmlDraft })}
            className="w-full py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-[11px]"
          >
            套用至外觀堆疊
          </button>
        </div>
      )}

      {/* Active Layer FX Stack List */}
      <div className="space-y-1.5">
        {activeLayer.fxStack.length === 0 ? (
          <div className="text-[11px] text-zinc-500 py-3 text-center border border-dashed border-zinc-800 rounded">
            目前圖層「{activeLayer.name}」尚無特效，點擊上方按鈕非破壞性疊加
          </div>
        ) : (
          activeLayer.fxStack.map((fx) => (
            <div key={fx.id} className="bg-[#18181B] border border-zinc-800 rounded-md p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => updateFXOnLayer(activeLayer.id, fx.id, { enabled: !fx.enabled })}
                    aria-label={`切換特效 ${fx.label}`}
                    className="text-zinc-400 hover:text-white"
                  >
                    {fx.enabled ? <Eye className="w-3.5 h-3.5 text-blue-400" /> : <EyeOff className="w-3.5 h-3.5 text-zinc-600" />}
                  </button>
                  <span className="truncate font-medium text-zinc-200 text-[11px]">{fx.label}</span>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button type="button" onClick={() => reorderFXOnLayer(activeLayer.id, fx.id, 'up')} aria-label="特效上移" className="p-0.5 text-zinc-500 hover:text-zinc-200">
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button type="button" onClick={() => reorderFXOnLayer(activeLayer.id, fx.id, 'down')} aria-label="特效下移" className="p-0.5 text-zinc-500 hover:text-zinc-200">
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button type="button" onClick={() => removeFXFromLayer(activeLayer.id, fx.id)} aria-label="移除特效" className="p-0.5 text-zinc-500 hover:text-red-400">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Dynamic Live Parameter Controls */}
              {fx.enabled && (
                <div className="space-y-1 pt-1 border-t border-zinc-800/80">
                  {fx.category === 'ai-3d' && (
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="text-zinc-400">PBR 材質球</span>
                      <select
                        value={String(fx.params.material || 'metal')}
                        onChange={(e) =>
                          updateFXOnLayer(activeLayer.id, fx.id, {
                            params: { ...fx.params, material: e.target.value as PBRMaterialPreset },
                          })
                        }
                        className="bg-zinc-900 border border-zinc-700 rounded px-1.5 py-0.5 text-zinc-200"
                      >
                        <option value="metal">拉絲金屬 (Metal)</option>
                        <option value="ceramic">霧面陶瓷 (Ceramic)</option>
                        <option value="glass">折射玻璃 (Glass)</option>
                        <option value="paper">棉質紙張 (Paper)</option>
                        <option value="clay">粗糙黏土 (Clay)</option>
                        <option value="custom">自訂光澤貼圖</option>
                      </select>
                    </div>
                  )}

                  {fx.category === 'ai-warp' && (
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="text-zinc-400">彎曲樣式</span>
                      <select
                        value={String(fx.params.preset || 'arc')}
                        onChange={(e) =>
                          updateFXOnLayer(activeLayer.id, fx.id, {
                            params: { ...fx.params, preset: e.target.value as WarpPresetId },
                          })
                        }
                        className="bg-zinc-900 border border-zinc-700 rounded px-1.5 py-0.5 text-zinc-200"
                      >
                        {WARP_PRESETS.map((wp) => (
                          <option key={wp.id} value={wp.id}>{wp.label}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {Object.entries(fx.params)
                    .filter(([, val]) => typeof val === 'number')
                    .slice(0, 3)
                    .map(([k, val]) => (
                      <label key={k} className="flex items-center justify-between gap-2 text-[10px] text-zinc-400">
                        <span className="w-14 truncate">{k}</span>
                        <input
                          type="range"
                          min={k.includes('bend') || k.includes('offset') ? -100 : 0}
                          max={k.includes('angle') || k.includes('rot') ? 360 : 100}
                          value={Number(val)}
                          onChange={(e) =>
                            updateFXOnLayer(activeLayer.id, fx.id, {
                              params: { ...fx.params, [k]: Number(e.target.value) },
                            })
                          }
                          className="flex-1 accent-blue-500"
                        />
                        <span className="font-mono-tabular w-7 text-right text-zinc-200">{Number(val)}</span>
                      </label>
                    ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
