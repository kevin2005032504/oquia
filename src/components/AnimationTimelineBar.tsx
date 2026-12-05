import React, { useEffect, useState } from 'react';
import {
  Copy,
  Download,
  Eye,
  Film,
  Pause,
  Play,
  Plus,
  X,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import { getCompositeCanvas } from '../core/canvasBridge';

export const AnimationTimelineBar: React.FC = () => {
  const animationBarOpen = useStudioStore((s) => s.animationBarOpen);
  const setAnimationBarOpen = useStudioStore((s) => s.setAnimationBarOpen);
  const documents = useStudioStore((s) => s.documents);
  const activeDocId = useStudioStore((s) => s.activeDocId);
  const addAnimationFrame = useStudioStore((s) => s.addAnimationFrame);
  const duplicateAnimationFrame = useStudioStore((s) => s.duplicateAnimationFrame);
  const setActiveFrameIndex = useStudioStore((s) => s.setActiveFrameIndex);
  const updateAnimationSettings = useStudioStore((s) => s.updateAnimationSettings);
  const showToast = useStudioStore((s) => s.showToast);

  const doc = documents.find((d) => d.id === activeDocId) || documents[0];
  const [playing, setPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!playing || !animationBarOpen) return;
    const interval = window.setInterval(() => {
      const current = useStudioStore.getState().getActiveDoc();
      const nextIdx = (current.activeFrameIndex + 1) % Math.max(1, current.framesCount);
      useStudioStore.getState().setActiveFrameIndex(nextIdx);
    }, Math.max(40, Math.round(1000 / Math.max(1, doc.fps))));
    return () => window.clearInterval(interval);
  }, [playing, animationBarOpen, doc.fps]);

  if (!animationBarOpen) return null;

  const handleExportWebM = async () => {
    const liveCanvas = getCompositeCanvas();
    if (!liveCanvas || typeof MediaRecorder === 'undefined') {
      showToast('瀏覽器不支援 WebM 錄影，改為匯出影格序列 PNG');
      return;
    }
    setExporting(true);
    try {
      const stream = liveCanvas.captureStream(doc.fps);
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm',
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${doc.name}_animation.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        setExporting(false);
        showToast('已匯出逐格動畫 WebM 影片');
      };

      recorder.start();
      for (let i = 0; i < doc.framesCount; i++) {
        setActiveFrameIndex(i);
        await new Promise((r) => setTimeout(r, Math.max(120, Math.round(1000 / doc.fps))));
      }
      recorder.stop();
    } catch {
      setExporting(false);
      showToast('動畫匯出失敗，請確認畫布內容');
    }
  };

  return (
    <section
      aria-label="逐格動畫時間軸"
      className="h-32 bg-[#18181B] border-t border-zinc-800 px-3 py-2 flex flex-col gap-2 shrink-0 z-30"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Film className="w-4 h-4 text-blue-400" />
          <span className="text-xs font-semibold text-zinc-200">逐格動畫時間軸</span>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? '暫停播放' : '播放動畫'}
            className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium flex items-center gap-1"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? '暫停' : '播放'}</span>
          </button>

          <label className="flex items-center gap-1.5 text-xs text-zinc-300 ml-2">
            <span>FPS</span>
            <input
              type="number"
              min={1}
              max={60}
              value={doc.fps}
              onChange={(e) => updateAnimationSettings({ fps: Math.max(1, Math.min(60, Number(e.target.value))) })}
              className="w-12 px-1.5 py-0.5 rounded bg-[#27272A] border border-zinc-700 font-mono-tabular text-xs text-zinc-100"
            />
          </label>

          <button
            type="button"
            onClick={() => updateAnimationSettings({ onionSkinEnabled: !doc.onionSkinEnabled })}
            aria-pressed={doc.onionSkinEnabled}
            className={`px-2 py-1 rounded border text-xs flex items-center gap-1 ${
              doc.onionSkinEnabled
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-[#27272A] border-zinc-700 text-zinc-400'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>洋蔥皮透視</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={addAnimationFrame}
            className="px-2 py-1 rounded bg-[#27272A] hover:bg-zinc-700 border border-zinc-700 text-xs text-zinc-200 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>新增影格</span>
          </button>
          <button
            type="button"
            onClick={duplicateAnimationFrame}
            className="px-2 py-1 rounded bg-[#27272A] hover:bg-zinc-700 border border-zinc-700 text-xs text-zinc-200 flex items-center gap-1"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>複製影格</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportWebM()}
            disabled={exporting}
            className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-medium flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting ? '錄製匯出中...' : '匯出 WebM'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setAnimationBarOpen(false);
            }}
            aria-label="收合動畫時間軸"
            className="p-1 rounded text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Frames Track */}
      <div className="flex-1 flex items-center gap-2 overflow-x-auto pb-1">
        {Array.from({ length: doc.framesCount }).map((_, idx) => {
          const active = doc.activeFrameIndex === idx;
          const layerCount = doc.layers.filter((l) => l.frameIndex === idx || idx === 0).length;
          return (
            <button
              key={`frame-${idx}`}
              type="button"
              onClick={() => setActiveFrameIndex(idx)}
              className={`w-24 h-14 rounded-lg border p-2 flex flex-col justify-between shrink-0 transition-colors ${
                active
                  ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                  : 'bg-[#202026] border-zinc-800 text-zinc-400 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                <span className="font-semibold">F{String(idx + 1).padStart(2, '0')}</span>
                {active && <span className="text-[10px] text-blue-300">目前</span>}
              </div>
              <div className="text-[10px] text-zinc-500 text-left">
                {layerCount} 圖層
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
