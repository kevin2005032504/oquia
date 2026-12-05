import React, { useState } from 'react';
import {
  Download,
  ImagePlus,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import { generateBatchWorkshopAsset } from '../core/aiEngine';
import { exportBatchWorkshopZip } from '../core/fileIOEngine';
import type { BatchWorkshopItem } from '../types/studio';

const CATEGORIES: BatchWorkshopItem['category'][] = ['背景', '人', '事', '物'];

export const BatchWorkshopModal: React.FC = () => {
  const activeModal = useStudioStore((s) => s.activeModal);
  const setActiveModal = useStudioStore((s) => s.setActiveModal);
  const batchItems = useStudioStore((s) => s.batchItems);
  const masterStyleDNA = useStudioStore((s) => s.masterStyleDNA);
  const aiConfig = useStudioStore((s) => s.aiConfig);
  const addBatchItem = useStudioStore((s) => s.addBatchItem);
  const removeBatchItem = useStudioStore((s) => s.removeBatchItem);
  const updateBatchItem = useStudioStore((s) => s.updateBatchItem);
  const addLayer = useStudioStore((s) => s.addLayer);
  const showToast = useStudioStore((s) => s.showToast);

  const [newCategory, setNewCategory] = useState<BatchWorkshopItem['category']>('背景');
  const [newPrompt, setNewPrompt] = useState('');
  const [isRunningAll, setIsRunningAll] = useState(false);

  if (activeModal !== 'batch-workshop') return null;

  const generateSingle = async (item: BatchWorkshopItem, rerollSeed = false) => {
    const nextSeed = rerollSeed ? Math.floor(Math.random() * 99999) : item.seed;
    updateBatchItem(item.id, { status: 'generating', seed: nextSeed });
    const dataUrl = await generateBatchWorkshopAsset(
      { ...item, seed: nextSeed },
      masterStyleDNA,
      aiConfig
    );
    updateBatchItem(item.id, { status: 'done', imageDataUrl: dataUrl });
  };

  const handleGenerateAll = async () => {
    setIsRunningAll(true);
    try {
      for (const item of batchItems) {
        await generateSingle(item, false);
      }
      showToast(`已完成 ${batchItems.length} 張 StyleDNA 風格鎖定批次資產生成`);
    } finally {
      setIsRunningAll(false);
    }
  };

  const handleDownloadZip = async () => {
    const ready = batchItems.filter((i) => i.imageDataUrl);
    if (ready.length === 0) {
      showToast('請先點擊「批次生成全部」產生圖像資產');
      return;
    }
    const bytes = await exportBatchWorkshopZip(ready, masterStyleDNA);
    showToast(`已打包下載 ${ready.length} 張資產與 .style 配方（${Math.round(bytes / 1024)} KB）`);
  };

  const handleSendToCanvas = (item: BatchWorkshopItem) => {
    if (!item.imageDataUrl) return;
    addLayer('raster', `批次資產 [${item.category}] ${item.prompt.slice(0, 14)}`, item.imageDataUrl);
    showToast(`已置入「${item.category}」資產為新點陣圖層`);
    setActiveModal('none');
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrompt.trim()) return;
    addBatchItem(newCategory, newPrompt.trim());
    setNewPrompt('');
  };

  const doneCount = batchItems.filter((i) => i.status === 'done' && i.imageDataUrl).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="StyleDNA 風格鎖定批次工坊"
        className="w-full max-w-5xl max-h-[86vh] bg-[#18181B] border border-zinc-700 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#202026] border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-zinc-100">
              批次工坊（MasterStyleDNA 風格鎖定 · 背景 / 人 / 事 / 物）
            </h2>
            <span className="text-xs font-mono-tabular text-zinc-400">
              {doneCount}/{batchItems.length} 完成
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleGenerateAll()}
              disabled={isRunningAll || batchItems.length === 0}
              className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isRunningAll ? '非同步批次生成中...' : '批次生成全部'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadZip()}
              className="px-3 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-medium flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>打包下載 ZIP（含 .style）</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('none')}
              aria-label="關閉批次工坊"
              className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Active StyleDNA Bar */}
        <div className="px-4 py-2 bg-[#1D1D22] border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-zinc-300">
              目前鎖定風格基因：
              <strong className="text-zinc-100 ml-1">
                {masterStyleDNA ? masterStyleDNA.name : '工作室預設色彩 DNA（可於色彩與風格室合成自訂 DNA）'}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-1">
            {(masterStyleDNA?.fullPalette || ['#18181B', '#3B82F6', '#F59E0B', '#F4F4F5']).slice(0, 6).map((hex, idx) => (
              <span
                key={`b-pal-${idx}`}
                style={{ backgroundColor: hex }}
                title={hex}
                className="w-4 h-4 rounded-sm border border-white/15 inline-block"
              />
            ))}
          </div>
        </div>

        {/* Add Queue Form */}
        <form
          onSubmit={handleAddItem}
          className="px-4 py-3 bg-[#18181B] border-b border-zinc-800 flex flex-wrap items-center gap-2"
        >
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as BatchWorkshopItem['category'])}
            aria-label="資產語義類別"
            className="px-2.5 py-1.5 rounded-md bg-[#27272A] border border-zinc-700 text-xs text-zinc-100"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                類別：{c}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newPrompt}
            onChange={(e) => setNewPrompt(e.target.value)}
            placeholder="輸入欲生成的場景、角色、事件或道具描述..."
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-md bg-[#27272A] border border-zinc-700 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-md bg-[#27272A] hover:bg-zinc-700 border border-zinc-700 text-xs text-zinc-100 font-medium flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>加入佇列</span>
          </button>
        </form>

        {/* Cards Grid */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {batchItems.map((item) => (
            <div
              key={item.id}
              className="bg-[#202026] border border-zinc-800 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-square bg-[#141418] relative flex items-center justify-center overflow-hidden">
                {item.imageDataUrl ? (
                  <img
                    src={item.imageDataUrl}
                    alt={item.prompt}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-4">
                    <span className="text-xs text-zinc-500">
                      {item.status === 'generating' ? '風格演算生成中...' : '尚未生成'}
                    </span>
                  </div>
                )}
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[11px] font-medium text-zinc-200 border border-zinc-700">
                  {item.category}
                </span>
                <button
                  type="button"
                  onClick={() => removeBatchItem(item.id)}
                  aria-label="移除此項"
                  className="absolute top-2 right-2 p-1 rounded bg-black/70 text-zinc-400 hover:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                <p className="text-xs text-zinc-200 line-clamp-2">{item.prompt}</p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void generateSingle(item, true)}
                    disabled={item.status === 'generating'}
                    className="flex-1 py-1.5 px-2 rounded bg-[#27272A] hover:bg-zinc-700 border border-zinc-700 text-[11px] text-zinc-200 flex items-center justify-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{item.imageDataUrl ? '重骰' : '生成'}</span>
                  </button>
                  {item.imageDataUrl && (
                    <button
                      type="button"
                      onClick={() => handleSendToCanvas(item)}
                      className="flex-1 py-1.5 px-2 rounded bg-blue-600 hover:bg-blue-500 text-[11px] text-white font-medium flex items-center justify-center gap-1"
                    >
                      <ImagePlus className="w-3 h-3" />
                      <span>置入畫布</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
