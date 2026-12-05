import React, { useRef } from 'react';
import {
  Brush,
  Download,
  Eraser,
  FolderOpen,
  Layers,
  Lock,
  LockOpen,
  Palette,
  PenTool,
  Redo2,
  RotateCcw,
  Sliders,
  Smartphone,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import { PERSONAS } from './TopPersonaBar';
import { MainCanvasViewport } from './MainCanvasViewport';
import { LayersPanel } from './LayersPanel';
import { ColorWheelPanel } from './ColorWheelPanel';
import { AppearanceFXPanel } from './AppearanceFXPanel';
import { StyleLabWorkspace } from './StyleLabWorkspace';
import { parseImportedStudioFile } from '../core/fileIOEngine';
import { getViewportLockLabel } from '../core/viewportLock';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { MobileSheetTab, PersonaId } from '../types/studio';

export const MobileStudioShell: React.FC = () => {
  const persona = useStudioStore((s) => s.persona);
  const setPersona = useStudioStore((s) => s.setPersona);
  const activeTool = useStudioStore((s) => s.activeTool);
  const setActiveTool = useStudioStore((s) => s.setActiveTool);
  const viewport = useStudioStore((s) => s.viewport);
  const setViewport = useStudioStore((s) => s.setViewport);
  const toggleViewportLockQuick = useStudioStore((s) => s.toggleViewportLockQuick);
  const resetViewportTransform = useStudioStore((s) => s.resetViewportTransform);
  const brush = useStudioStore((s) => s.brush);
  const updateBrush = useStudioStore((s) => s.updateBrush);
  const mobileSheet = useStudioStore((s) => s.mobileSheet);
  const setMobileSheet = useStudioStore((s) => s.setMobileSheet);
  const setActiveModal = useStudioStore((s) => s.setActiveModal);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const importDocumentOrLayers = useStudioStore((s) => s.importDocumentOrLayers);
  const showToast = useStudioStore((s) => s.showToast);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const handleOpenFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const parsed = await parseImportedStudioFile(f);
      importDocumentOrLayers(parsed);
    } catch {
      showToast('開啟檔案失敗');
    }
    e.target.value = '';
  };

  const lockActive = viewport.viewportLock !== 'unlocked';

  return (
    <div className="flex md:hidden flex-col h-[100dvh] w-full bg-[#18181B] text-zinc-100 overflow-hidden select-none">
      <input
        ref={fileInputRef}
        type="file"
        accept=".psd,.svg,.ai,.pdf,.clx,.style,.png,.jpg,.jpeg,.webp"
        onChange={handleOpenFile}
        className="hidden"
      />

      {/* Compact Top Bar (~48px + safe-area-top) */}
      <header className="safe-top h-12 bg-[#18181B] border-b border-zinc-800 px-2.5 flex items-center justify-between gap-2 shrink-0 z-30">
        <div className="flex items-center gap-1.5 min-w-0">
          <img src="/icon.svg" alt="Coloroox" className="w-6 h-6 rounded shrink-0" />
          <select
            value={persona}
            onChange={(e) => setPersona(e.target.value as PersonaId)}
            aria-label="切換創作模式"
            className="bg-[#27272A] border border-zinc-700 rounded-md px-2 py-1.5 text-xs font-semibold text-zinc-100 min-h-[36px]"
          >
            {PERSONAS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleViewportLockQuick}
            aria-label={`畫布鎖定：${getViewportLockLabel(viewport.viewportLock)}`}
            className={`min-w-[44px] min-h-[40px] px-2 rounded-lg border flex items-center justify-center gap-1 text-xs font-medium ${
              lockActive
                ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                : 'bg-[#27272A] border-zinc-700 text-zinc-300'
            }`}
          >
            {lockActive ? <Lock className="w-4 h-4" /> : <LockOpen className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="開啟檔案"
            className="min-w-[44px] min-h-[40px] rounded-lg bg-[#27272A] border border-zinc-700 text-zinc-200 flex items-center justify-center"
          >
            <FolderOpen className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('export')}
            aria-label="匯出檔案"
            className="min-w-[44px] min-h-[40px] rounded-lg bg-blue-600 text-white flex items-center justify-center"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Canvas Stage (>= 80% of screen height) */}
      <main className="flex-1 min-h-0 relative flex">
        <MainCanvasViewport />

        {/* Quick Stylus-Only Palm Rejection & Reset Floating Pill (Bottom-Right cleanly above HUD) */}
        <div className="absolute right-2.5 bottom-14 z-20 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setViewport({ stylusOnly: !viewport.stylusOnly })}
            aria-label="切換僅手寫筆繪圖防誤觸"
            aria-pressed={viewport.stylusOnly}
            className={`min-w-[44px] min-h-[44px] rounded-full border shadow-lg flex items-center justify-center ${
              viewport.stylusOnly
                ? 'bg-blue-600 border-blue-400 text-white'
                : 'bg-[#27272A]/95 border-zinc-700 text-zinc-300'
            }`}
            title="僅手寫筆繪圖（防手掌誤觸）"
          >
            <PenTool className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetViewportTransform}
            aria-label="畫布置中歸零"
            className="min-w-[44px] min-h-[44px] rounded-full bg-[#27272A]/95 border border-zinc-700 text-zinc-300 shadow-lg flex items-center justify-center"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </main>

      {/* Bottom Floating Studio Dock (>= 44px touch targets + safe-area-bottom) */}
      <nav
        aria-label="行動創作工具列"
        className="safe-bottom bg-[#18181B] border-t border-zinc-800 px-2 py-1.5 flex items-center justify-between gap-1 shrink-0 z-30"
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={undo}
            aria-label="復原"
            className="min-w-[44px] min-h-[44px] rounded-lg bg-[#27272A] text-zinc-200 flex items-center justify-center"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            aria-label="重做"
            className="min-w-[44px] min-h-[44px] rounded-lg bg-[#27272A] text-zinc-200 flex items-center justify-center"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTool('brush')}
            aria-label="筆刷"
            className={`min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center ${
              activeTool === 'brush' ? 'bg-blue-600 text-white' : 'bg-[#27272A] text-zinc-300'
            }`}
          >
            <Brush className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveTool('eraser')}
            aria-label="橡皮擦"
            className={`min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center ${
              activeTool === 'eraser' ? 'bg-blue-600 text-white' : 'bg-[#27272A] text-zinc-300'
            }`}
          >
            <Eraser className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMobileSheet('tools')}
            aria-label="筆刷參數"
            className={`min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center ${
              mobileSheet === 'tools' ? 'bg-blue-600/30 text-blue-300' : 'bg-[#27272A] text-zinc-300'
            }`}
          >
            <Sliders className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          {(
            [
              { id: 'color', label: '色彩', icon: <Palette className="w-4 h-4" /> },
              { id: 'layers', label: '圖層', icon: <Layers className="w-4 h-4" /> },
              { id: 'fx', label: '特效', icon: <Sparkles className="w-4 h-4" /> },
            ] as { id: MobileSheetTab; label: string; icon: React.ReactNode }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMobileSheet(item.id)}
              aria-label={item.label}
              className={`min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center ${
                mobileSheet === item.id ? 'bg-blue-600 text-white' : 'bg-[#27272A] text-zinc-300'
              }`}
            >
              {item.icon}
            </button>
          ))}
        </div>
      </nav>

      {/* Bottom Sheet Drawer */}
      {mobileSheet !== 'none' && (
        <div className="fixed inset-x-0 bottom-0 z-40 max-h-[72dvh] bg-[#1F1F24] border-t border-zinc-700 rounded-t-2xl shadow-2xl flex flex-col overflow-hidden safe-bottom">
          <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-zinc-100">
                {mobileSheet === 'layers' && '圖層管理'}
                {mobileSheet === 'color' && '色彩與色域輪'}
                {mobileSheet === 'fx' && '外觀與特效堆疊'}
                {mobileSheet === 'style' && '1–15 圖風格萃取室'}
                {mobileSheet === 'tools' && '筆刷大小 / 不透明度 / PWA'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileSheet('none')}
              aria-label="關閉面板抽屜"
              className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-zinc-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {mobileSheet === 'layers' && <LayersPanel />}
            {mobileSheet === 'color' && <ColorWheelPanel />}
            {mobileSheet === 'fx' && <AppearanceFXPanel />}
            {mobileSheet === 'style' && <StyleLabWorkspace />}
            {mobileSheet === 'tools' && (
              <div className="space-y-4 text-xs">
                <div>
                  <div className="flex justify-between text-zinc-300 mb-1">
                    <span>筆刷尺寸</span>
                    <span className="font-mono-tabular">{brush.size} px</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={160}
                    value={brush.size}
                    onChange={(e) => updateBrush({ size: Number(e.target.value) })}
                    className="w-full h-2 accent-blue-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-zinc-300 mb-1">
                    <span>筆刷不透明度</span>
                    <span className="font-mono-tabular">{brush.opacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={brush.opacity}
                    onChange={(e) => updateBrush({ opacity: Number(e.target.value) })}
                    className="w-full h-2 accent-blue-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setMobileSheet('style')}
                    className="py-3 rounded-lg bg-[#27272A] border border-zinc-700 text-zinc-200 font-medium"
                  >
                    開啟風格萃取室
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileSheet('none');
                      setActiveModal('new-doc');
                    }}
                    className="py-3 rounded-lg bg-[#27272A] border border-zinc-700 text-zinc-200 font-medium"
                  >
                    新建空白畫布
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileSheet('none');
                      setActiveModal('filter-gallery');
                    }}
                    className="py-3 rounded-lg bg-[#27272A] border border-zinc-700 text-zinc-200 font-medium"
                  >
                    濾鏡收藏館 / 液化
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileSheet('none');
                      setActiveModal('batch-workshop');
                    }}
                    className="py-3 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 font-medium"
                  >
                    批次工坊
                  </button>
                </div>
                {!isInstalled && isInstallable && (
                  <button
                    type="button"
                    onClick={() => void install()}
                    className="w-full py-3 rounded-lg bg-blue-600 text-white font-semibold flex items-center justify-center gap-2"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>安裝 Coloroox Pro 至手機桌面</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
