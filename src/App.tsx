/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { useStudioStore } from './store/useStudioStore';
import { TopPersonaBar } from './components/TopPersonaBar';
import { ContextBar } from './components/ContextBar';
import { DynamicToolbar } from './components/DynamicToolbar';
import { MainCanvasViewport } from './components/MainCanvasViewport';
import { RightDockPanels } from './components/RightDockPanels';
import { StyleLabWorkspace } from './components/StyleLabWorkspace';
import { FilterGalleryModal } from './components/FilterGalleryModal';
import { ThreeDMannequinModal } from './components/ThreeDMannequinModal';
import { AnimationTimelineBar } from './components/AnimationTimelineBar';
import { BatchWorkshopModal } from './components/BatchWorkshopModal';
import { StudioModals } from './components/StudioModals';
import { MobileStudioShell } from './components/MobileStudioShell';
import { parseImportedStudioFile } from './core/fileIOEngine';

export default function App() {
  const styleLabExpanded = useStudioStore((s) => s.styleLabExpanded);
  const toastMessage = useStudioStore((s) => s.toastMessage);
  const importDocumentOrLayers = useStudioStore((s) => s.importDocumentOrLayers);
  const showToast = useStudioStore((s) => s.showToast);

  // Register PWA Service Worker cleanly
  useEffect(() => {
    try {
      registerSW({
        immediate: true,
        onOfflineReady() {
          useStudioStore.getState().showToast('Coloroox Pro 已快取完成，支援離線創作');
        },
      });
    } catch {
      // Dev/sandbox fallback without SW error
    }
  }, []);

  // Global Studio Keyboard Shortcuts (Shift+L Viewport Lock, Ctrl/Cmd+Z/Y, Tool hotkeys)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const store = useStudioStore.getState();

      // Shift + L: 3-Stage Quick Viewport Lock Toggle
      if (e.shiftKey && (e.key === 'L' || e.key === 'l')) {
        e.preventDefault();
        store.toggleViewportLockQuick();
        return;
      }

      // Undo / Redo
      if ((e.metaKey || e.ctrlKey) && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault();
        store.redo();
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === 'b') store.setActiveTool('brush');
      else if (key === 'e') store.setActiveTool('eraser');
      else if (key === 'w') store.setActiveTool('magic-wand');
      else if (key === 'g') store.setActiveTool('paint-bucket');
      else if (key === 'i') store.setActiveTool('eyedropper');
      else if (key === 'p') store.setActiveTool('pen');
      else if (key === 'v') store.setActiveTool('move');
      else if (key === 'a') store.setActiveTool('direct-select');
      else if (key === 't') store.setActiveTool('text');
      else if (key === 'x') store.swapColors();
      else if (key === 'h') store.setActiveTool('hand');
      else if (key === 'z') store.setActiveTool('zoom');
      else if (key === '0') store.resetViewportTransform();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Global drag-and-drop file opener (.psd, .svg, .ai, .pdf, .clx, .style, PNG/JPG/WebP)
  const handleGlobalDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.files || e.dataTransfer.files.length === 0) return;
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    try {
      const parsed = await parseImportedStudioFile(file);
      importDocumentOrLayers(parsed);
    } catch (err) {
      showToast(`拖曳開啟檔案失敗：${err instanceof Error ? err.message : '格式不支援'}`);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) e.preventDefault();
      }}
      onDrop={(e) => void handleGlobalDrop(e)}
      className="h-[100dvh] w-screen overflow-hidden bg-[#18181B] text-zinc-100 flex flex-col"
    >
      {/* Desktop / Tablet Studio Shell (>= 768px) */}
      <div className="hidden md:flex flex-col h-full w-full overflow-hidden">
        <TopPersonaBar />
        <ContextBar />

        <div className="flex-1 min-h-0 flex overflow-hidden">
          <DynamicToolbar />

          {/* Central Workspace: StyleLab Split (in Color & Style Persona) + Infinite Canvas */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            <div className="flex-1 min-h-0 flex overflow-hidden">
              {styleLabExpanded && (
                <div className="w-full xl:w-[66%] max-w-[960px] h-full shrink-0 overflow-hidden">
                  <StyleLabWorkspace />
                </div>
              )}
              <div className="flex-1 min-w-0 h-full relative flex">
                <MainCanvasViewport />
              </div>
            </div>
            <AnimationTimelineBar />
          </div>

          <RightDockPanels />
        </div>
      </div>

      {/* Mobile Touch Studio Shell (< 768px) */}
      <MobileStudioShell />

      {/* Unified Modals across Desktop & Mobile */}
      <StudioModals />
      <FilterGalleryModal />
      <ThreeDMannequinModal />
      <BatchWorkshopModal />

      {/* Global Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#27272A] border border-blue-500/50 text-zinc-100 text-xs font-medium shadow-2xl max-w-[90vw] truncate"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
