import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Box,
  ChevronDown,
  Cpu,
  Download,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Lock,
  LockOpen,
  Palette,
  PenTool,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tablet,
  Upload,
} from 'lucide-react';
import type { PersonaId, ViewportLockMode } from '../types/studio';
import { useStudioStore } from '../store/useStudioStore';
import { parseImportedStudioFile } from '../core/fileIOEngine';
import { getViewportLockLabel } from '../core/viewportLock';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PERSONAS: { id: PersonaId; label: string; shortLabel: string; icon: React.ReactNode }[] = [
  { id: 'color-style', label: '色彩與風格', shortLabel: '色彩風格', icon: <Palette className="w-4 h-4" /> },
  { id: 'illustration', label: '插畫繪圖', shortLabel: '插畫繪圖', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'vector', label: '向量設計', shortLabel: '向量設計', icon: <PenTool className="w-4 h-4" /> },
  { id: 'photo', label: '影像修圖', shortLabel: '影像修圖', icon: <ImageIcon className="w-4 h-4" /> },
  { id: 'publishing', label: '出版排版', shortLabel: '出版排版', icon: <BookOpen className="w-4 h-4" /> },
];

export const TopPersonaBar: React.FC = () => {
  const persona = useStudioStore((s) => s.persona);
  const setPersona = useStudioStore((s) => s.setPersona);
  const viewport = useStudioStore((s) => s.viewport);
  const setViewport = useStudioStore((s) => s.setViewport);
  const setViewportLock = useStudioStore((s) => s.setViewportLock);
  const toggleViewportLockQuick = useStudioStore((s) => s.toggleViewportLockQuick);
  const resetViewportTransform = useStudioStore((s) => s.resetViewportTransform);
  const setActiveModal = useStudioStore((s) => s.setActiveModal);
  const animationBarOpen = useStudioStore((s) => s.animationBarOpen);
  const setAnimationBarOpen = useStudioStore((s) => s.setAnimationBarOpen);
  const importDocumentOrLayers = useStudioStore((s) => s.importDocumentOrLayers);
  const showToast = useStudioStore((s) => s.showToast);

  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [lockMenuOpen, setLockMenuOpen] = useState(false);
  const [pwaGuideOpen, setPwaGuideOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { isInstallable, isInstalled, isIOS, isOnline, install } = usePWAInstall();

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseImportedStudioFile(file);
      importDocumentOrLayers(parsed);
    } catch (err) {
      showToast(`開啟檔案失敗：${err instanceof Error ? err.message : '格式不支援'}`);
    }
    e.target.value = '';
    setFileMenuOpen(false);
  };

  const handlePwaClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setPwaGuideOpen(true);
    }
  };

  const lockColor =
    viewport.viewportLock === 'lock-all'
      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
      : viewport.viewportLock === 'lock-rotation'
        ? 'bg-blue-500/20 text-blue-300 border-blue-500/50'
        : 'bg-[#27272A] text-zinc-300 border-zinc-700 hover:bg-zinc-700/70';

  return (
    <header className="h-12 bg-[#18181B] border-b border-zinc-800 px-3 flex items-center justify-between gap-3 shrink-0 z-40">
      <input
        ref={fileInputRef}
        type="file"
        accept=".psd,.svg,.ai,.pdf,.clx,.style,.png,.jpg,.jpeg,.webp"
        onChange={handleFileImport}
        className="hidden"
        aria-label="開啟或置入檔案"
      />

      {/* Left Zone: Brand + File Menu */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-2 pr-2 border-r border-zinc-800">
          <img src="/icon.svg" alt="Coloroox" className="w-6 h-6 rounded-md shrink-0" />
          <span className="text-sm font-bold tracking-tight text-zinc-100 whitespace-nowrap">
            Coloroox Pro
          </span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setFileMenuOpen((v) => !v)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors whitespace-nowrap"
            aria-expanded={fileMenuOpen}
            aria-label="檔案選單"
          >
            <FolderOpen className="w-3.5 h-3.5 text-zinc-400" />
            <span>檔案</span>
            <ChevronDown className="w-3 h-3 text-zinc-400" />
          </button>

          {fileMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setFileMenuOpen(false)} />
              <div className="absolute left-0 top-full mt-1 w-56 bg-[#27272A] border border-zinc-700 rounded-lg shadow-xl py-1.5 z-50 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal('new-doc');
                    setFileMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-zinc-100 hover:bg-zinc-700/70 flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5 text-blue-400" />
                  <span>新建文件（A4 / 300 DPI）</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full px-3 py-2 text-left text-zinc-100 hover:bg-zinc-700/70 flex items-center gap-2"
                >
                  <Upload className="w-3.5 h-3.5 text-zinc-400" />
                  <span>開啟 / 置入（PSD/SVG/AI/PDF/CLX）</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal('resize-doc');
                    setFileMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-zinc-100 hover:bg-zinc-700/70 flex items-center gap-2"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
                  <span>調整影像尺寸 / 畫布 / DPI</span>
                </button>
                <div className="my-1 border-t border-zinc-700/80" />
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal('export');
                    setFileMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-zinc-100 hover:bg-blue-600/30 flex items-center gap-2 font-medium"
                >
                  <Download className="w-3.5 h-3.5 text-blue-400" />
                  <span>匯出（PSD / PDF-X / 300 DPI PNG）</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Center Zone: Affinity StudioLink 5 Personas */}
      <nav
        aria-label="五大創作工作區"
        className="flex items-center gap-1 bg-[#27272A] p-1 rounded-lg border border-zinc-800 overflow-x-auto"
      >
        {PERSONAS.map((p) => {
          const active = persona === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPersona(p.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-zinc-300 hover:text-white hover:bg-zinc-700/60'
              }`}
              aria-pressed={active}
            >
              {p.icon}
              <span>{p.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right Zone: Viewport Lock, 3D Mannequin, Animation, Batch Workshop, AI Settings, PWA */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* 3-Stage Viewport Lock Button + Dropdown */}
        <div className="relative flex items-center">
          <button
            type="button"
            onClick={toggleViewportLockQuick}
            title="切換畫布鎖定 (Shift + L)"
            aria-label={`畫布鎖定狀態：${getViewportLockLabel(viewport.viewportLock)}`}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-l-md border text-xs font-medium transition-colors whitespace-nowrap ${lockColor}`}
          >
            {viewport.viewportLock === 'unlocked' ? (
              <LockOpen className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            <span className="hidden xl:inline">{getViewportLockLabel(viewport.viewportLock)}</span>
          </button>
          <button
            type="button"
            onClick={() => setLockMenuOpen((v) => !v)}
            aria-label="展開畫布鎖定選項"
            className={`px-1.5 py-1.5 rounded-r-md border border-l-0 text-xs transition-colors ${lockColor}`}
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {lockMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setLockMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-1 w-52 bg-[#27272A] border border-zinc-700 rounded-lg shadow-xl py-1.5 z-50 text-xs">
                {(['unlocked', 'lock-rotation', 'lock-all'] as ViewportLockMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setViewportLock(m);
                      setLockMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-zinc-700/70 ${
                      viewport.viewportLock === m ? 'text-blue-400 font-semibold' : 'text-zinc-200'
                    }`}
                  >
                    <span>{getViewportLockLabel(m)}</span>
                    {m === 'lock-all' && <span className="text-[10px] text-zinc-400 font-mono-tabular">Shift+L</span>}
                  </button>
                ))}
                <div className="my-1 border-t border-zinc-700" />
                <button
                  type="button"
                  onClick={() => {
                    resetViewportTransform();
                    setLockMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-zinc-200 hover:bg-zinc-700/70 flex items-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
                  <span>一鍵置中並歸零角度</span>
                </button>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setActiveModal('mannequin-3d')}
          title="3D 可動人偶素描輔助"
          aria-label="開啟 3D 人偶輔助"
          className="p-1.5 rounded-md bg-[#27272A] border border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-700 transition-colors"
        >
          <Box className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setAnimationBarOpen(!animationBarOpen)}
          title="逐格動畫時間軸"
          aria-label="切換動畫時間軸"
          aria-pressed={animationBarOpen}
          className={`p-1.5 rounded-md border transition-colors ${
            animationBarOpen
              ? 'bg-blue-600/20 border-blue-500 text-blue-300'
              : 'bg-[#27272A] border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-700'
          }`}
        >
          <Film className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setViewport({ tabletRingsEnabled: !viewport.tabletRingsEnabled })}
          title="平板/觸控雙圓環模式"
          aria-label="切換平板雙圓環模式"
          aria-pressed={viewport.tabletRingsEnabled}
          className={`p-1.5 rounded-md border transition-colors ${
            viewport.tabletRingsEnabled
              ? 'bg-blue-600/20 border-blue-500 text-blue-300'
              : 'bg-[#27272A] border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-700'
          }`}
        >
          <Tablet className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('batch-workshop')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 text-xs font-medium transition-colors whitespace-nowrap"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>批次工坊</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('ai-settings')}
          aria-label="AI 引擎設定"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#27272A] border border-zinc-700 text-zinc-200 hover:bg-zinc-700 text-xs font-medium transition-colors whitespace-nowrap"
        >
          <Cpu className="w-3.5 h-3.5 text-blue-400" />
          <span className="hidden lg:inline">AI 設定</span>
        </button>

        {!isInstalled && (
          <button
            type="button"
            onClick={handlePwaClick}
            title="安裝到手機或桌面為獨立 PWA App"
            aria-label="安裝到手機桌面"
            className="flex items-center gap-1 px-2 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">安裝 App</span>
          </button>
        )}
      </div>

      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 px-3 py-1.5 rounded-md bg-amber-600 text-white text-xs font-medium shadow-lg">
          離線模式運作中 · 已啟用本地快取與演算法引擎
        </div>
      )}

      {pwaGuideOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#27272A] border border-zinc-700 rounded-xl p-5 shadow-2xl">
            <h3 className="text-base font-semibold text-zinc-100">安裝 Coloroox Pro 至主畫面</h3>
            <p className="mt-2 text-xs text-zinc-300 leading-relaxed">
              {isIOS
                ? '1. 點擊 Safari 底部「分享」按鈕。\n2. 往下滑選擇「加入主畫面」即可全螢幕獨立執行。'
                : '點擊瀏覽器網址列右側的「安裝應用程式」圖示，或於手機 Chrome 右上角選單選擇「安裝應用程式 / 加入主畫面」。'}
            </p>
            <button
              type="button"
              onClick={() => setPwaGuideOpen(false)}
              className="mt-4 w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
            >
              了解
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
