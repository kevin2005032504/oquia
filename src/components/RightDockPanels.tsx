import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Brush,
  CheckCircle2,
  ChevronRight,
  Compass,
  History,
  Play,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Type,
  Upload,
  Video,
} from 'lucide-react';
import type { RightPanelTab, RulerMode } from '../types/studio';
import { useStudioStore } from '../store/useStudioStore';
import { ColorWheelPanel } from './ColorWheelPanel';
import { LayersPanel } from './LayersPanel';
import { AppearanceFXPanel } from './AppearanceFXPanel';
import { parseExternalBrushFile } from '../core/brushEngine';
import { DEFAULT_CAMERA_RAW } from '../core/fxPipeline';
import { runPublishingPreflight } from '../core/publishingEngine';

const TABS: { id: RightPanelTab; label: string; icon: React.ReactNode }[] = [
  { id: 'appearance', label: '特效', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'brushes', label: '筆刷', icon: <Brush className="w-3.5 h-3.5" /> },
  { id: 'adjustments', label: '調色', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
  { id: 'typography', label: '排版', icon: <Type className="w-3.5 h-3.5" /> },
  { id: 'rulers', label: '尺規', icon: <Compass className="w-3.5 h-3.5" /> },
  { id: 'history', label: '歷史', icon: <History className="w-3.5 h-3.5" /> },
];

export const RightDockPanels: React.FC = () => {
  const rightPanelTab = useStudioStore((s) => s.rightPanelTab);
  const setRightPanelTab = useStudioStore((s) => s.setRightPanelTab);
  const rightPanelCollapsed = useStudioStore((s) => s.rightPanelCollapsed);
  const toggleRightPanel = useStudioStore((s) => s.toggleRightPanel);
  const documents = useStudioStore((s) => s.documents);
  const activeDocId = useStudioStore((s) => s.activeDocId);
  const brush = useStudioStore((s) => s.brush);
  const updateBrush = useStudioStore((s) => s.updateBrush);
  const brushPresets = useStudioStore((s) => s.brushPresets);
  const selectBrushPreset = useStudioStore((s) => s.selectBrushPreset);
  const addImportedBrushPreset = useStudioStore((s) => s.addImportedBrushPreset);
  const timelapseFrames = useStudioStore((s) => s.timelapseFrames);
  const timelapseRecording = useStudioStore((s) => s.timelapseRecording);
  const toggleTimelapseRecording = useStudioStore((s) => s.toggleTimelapseRecording);
  const updateActiveCameraRaw = useStudioStore((s) => s.updateActiveCameraRaw);
  const addFXToLayer = useStudioStore((s) => s.addFXToLayer);
  const updateLayer = useStudioStore((s) => s.updateLayer);
  const addPublishingPage = useStudioStore((s) => s.addPublishingPage);
  const setActivePageIndex = useStudioStore((s) => s.setActivePageIndex);
  const updatePublishingSettings = useStudioStore((s) => s.updatePublishingSettings);
  const viewport = useStudioStore((s) => s.viewport);
  const setViewport = useStudioStore((s) => s.setViewport);
  const setRulerMode = useStudioStore((s) => s.setRulerMode);
  const jumpToHistoryNode = useStudioStore((s) => s.jumpToHistoryNode);
  const showToast = useStudioStore((s) => s.showToast);

  const brushFileRef = useRef<HTMLInputElement>(null);
  const [timelapsePreviewIdx, setTimelapsePreviewIdx] = useState<number | null>(null);

  const doc = documents.find((d) => d.id === activeDocId) || documents[0];
  const activeLayer = doc.layers.find((l) => l.id === doc.activeLayerId) || doc.layers[0];
  const adjLayer = doc.layers.find((l) => l.type === 'adjustment');
  const camRaw = adjLayer?.adjustments || DEFAULT_CAMERA_RAW;
  const textLayer = activeLayer.type === 'text' ? activeLayer : doc.layers.find((l) => l.type === 'text');
  const preflightIssues = runPublishingPreflight(doc);

  const handleBrushImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const preset = parseExternalBrushFile(file.name, buf);
    addImportedBrushPreset(preset);
    e.target.value = '';
  };

  const handlePlayTimelapse = () => {
    if (timelapseFrames.length === 0) {
      showToast('請先在畫布繪製幾筆，系統會自動錄製縮時影格');
      return;
    }
    let idx = 0;
    setTimelapsePreviewIdx(0);
    const timer = window.setInterval(() => {
      idx++;
      if (idx >= timelapseFrames.length) {
        window.clearInterval(timer);
        setTimelapsePreviewIdx(null);
      } else {
        setTimelapsePreviewIdx(idx);
      }
    }, 240);
  };

  const handleExportTimelapseWebM = async () => {
    if (timelapseFrames.length === 0) {
      showToast('尚無縮時影格可匯出');
      return;
    }
    try {
      const c = document.createElement('canvas');
      c.width = 640;
      c.height = 480;
      const ctx = c.getContext('2d')!;
      const stream = c.captureStream(12);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${doc.name}_timelapse.webm`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('已匯出縮時錄影 WebM 短影音');
      };
      recorder.start();
      for (const frame of timelapseFrames) {
        await new Promise<void>((res) => {
          const img = new Image();
          img.onload = () => {
            ctx.drawImage(img, 0, 0, c.width, c.height);
            setTimeout(res, 110);
          };
          img.onerror = () => res();
          img.src = frame;
        });
      }
      recorder.stop();
    } catch {
      showToast('瀏覽器不支援 MediaRecorder WebM，請使用最新版 Chrome/Edge');
    }
  };

  if (rightPanelCollapsed) {
    return (
      <div className="w-9 bg-[#1F1F23] border-l border-zinc-800 flex flex-col items-center py-2 gap-2 shrink-0">
        <button
          type="button"
          onClick={toggleRightPanel}
          aria-label="展開右側工作室面板"
          className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100"
        >
          <ChevronRight className="w-4 h-4 rotate-180" />
        </button>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setRightPanelTab(t.id)}
            title={t.label}
            aria-label={t.label}
            className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            {t.icon}
          </button>
        ))}
      </div>
    );
  }

  return (
    <aside
      aria-label="右側可折疊工作室面板"
      className="w-72 bg-[#1F1F23] border-l border-zinc-800 flex flex-col shrink-0 overflow-hidden z-30"
    >
      {/* Collapsible Header */}
      <div className="h-8 px-2.5 bg-[#18181B] border-b border-zinc-800 flex items-center justify-between shrink-0">
        <span className="text-[11px] font-semibold text-zinc-300">工作室面板</span>
        <button
          type="button"
          onClick={toggleRightPanel}
          aria-label="折疊右側面板"
          className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrollable Dock Container */}
      <div className="flex-1 overflow-y-auto studio-scroll">
        {/* Always-mounted Color Wheel + Layers */}
        <ColorWheelPanel />
        <LayersPanel />

        {/* 6 Dockable Feature Tabs */}
        <div className="grid grid-cols-6 border-b border-zinc-800 bg-[#18181B]">
          {TABS.map((t) => {
            const active = rightPanelTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setRightPanelTab(t.id)}
                className={`py-2 flex flex-col items-center gap-0.5 text-[10px] border-b-2 transition-colors ${
                  active
                    ? 'border-blue-500 text-blue-400 bg-[#27272A]'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Appearance & FX Stack */}
        {rightPanelTab === 'appearance' && <AppearanceFXPanel />}

        {/* Tab 2: Brush Library, .abr/.sut Importer & Timelapse */}
        {rightPanelTab === 'brushes' && (
          <div className="p-2.5 space-y-2.5 text-xs">
            <input
              ref={brushFileRef}
              type="file"
              accept=".abr,.sut"
              onChange={handleBrushImport}
              className="hidden"
            />
            <div className="flex items-center justify-between">
              <span className="font-semibold text-zinc-200">筆刷庫與動態設定</span>
              <button
                type="button"
                onClick={() => brushFileRef.current?.click()}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] text-zinc-200"
              >
                <Upload className="w-3 h-3" />
                <span>匯入 .abr/.sut</span>
              </button>
            </div>
            <div className="space-y-1">
              {brushPresets.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => selectBrushPreset(pr)}
                  className={`w-full text-left px-2 py-1.5 rounded border text-[11px] transition-colors ${
                    brush.id === pr.id
                      ? 'bg-blue-600/20 border-blue-500/50 text-blue-200'
                      : 'bg-[#18181B] border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {pr.name}
                </button>
              ))}
            </div>
            <div className="bg-[#18181B] border border-zinc-800 rounded p-2 space-y-1.5 text-[11px]">
              <label className="flex items-center justify-between gap-2">
                <span className="text-zinc-400">濕畫混色</span>
                <input type="range" min={0} max={100} value={brush.wetMix} onChange={(e) => updateBrush({ wetMix: Number(e.target.value) })} className="w-28 accent-blue-500" />
                <span className="font-mono-tabular w-7">{brush.wetMix}%</span>
              </label>
              <label className="flex items-center justify-between gap-2">
                <span className="text-zinc-400">筆刷硬度</span>
                <input type="range" min={5} max={100} value={brush.hardness} onChange={(e) => updateBrush({ hardness: Number(e.target.value) })} className="w-28 accent-blue-500" />
                <span className="font-mono-tabular w-7">{brush.hardness}%</span>
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-zinc-300">雙重筆刷質感 (Dual Brush)</span>
                <input type="checkbox" checked={brush.dualBrushEnabled} onChange={(e) => updateBrush({ dualBrushEnabled: e.target.checked })} className="accent-blue-500" />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-zinc-300">筆壓控制大小</span>
                <input type="checkbox" checked={brush.pressureSize} onChange={(e) => updateBrush({ pressureSize: e.target.checked })} className="accent-blue-500" />
              </label>
            </div>

            {/* Time-lapse Recorder */}
            <div className="bg-[#18181B] border border-zinc-800 rounded p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-200 font-medium flex items-center gap-1">
                  <Video className="w-3.5 h-3.5 text-amber-400" />
                  <span>縮時錄影 ({timelapseFrames.length} 格)</span>
                </span>
                <label className="flex items-center gap-1 text-[10px] text-zinc-400 cursor-pointer">
                  <input type="checkbox" checked={timelapseRecording} onChange={toggleTimelapseRecording} className="accent-blue-500" />
                  <span>自動記錄</span>
                </label>
              </div>
              {timelapsePreviewIdx !== null && timelapseFrames[timelapsePreviewIdx] && (
                <img
                  src={timelapseFrames[timelapsePreviewIdx]}
                  alt="縮時預覽"
                  className="w-full h-24 object-contain rounded border border-zinc-700 bg-black"
                />
              )}
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={handlePlayTimelapse} className="py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center justify-center gap-1 text-[11px]">
                  <Play className="w-3 h-3" /> 播放預覽
                </button>
                <button type="button" onClick={handleExportTimelapseWebM} className="py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-[11px]">
                  匯出 WebM
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Camera Raw, Gradient Map, Risograph & Neural Filters */}
        {rightPanelTab === 'adjustments' && (
          <div className="p-2.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-zinc-200">Camera Raw 即時調色</span>
              <button
                type="button"
                onClick={() => updateActiveCameraRaw({ ...DEFAULT_CAMERA_RAW })}
                className="text-[11px] text-zinc-400 hover:text-zinc-200"
              >
                重設參數
              </button>
            </div>
            <div className="space-y-1.5 text-[11px]">
              {(
                [
                  ['temperature', '色溫', -100, 100, 1],
                  ['exposure', '曝光度', -2, 2, 0.1],
                  ['contrast', '對比度', -100, 100, 1],
                  ['highlights', '高光', -100, 100, 1],
                  ['shadows', '陰影', -100, 100, 1],
                  ['clarity', '清晰度 / 去朦朧', -100, 100, 1],
                  ['saturation', '飽和度', -100, 100, 1],
                  ['curveMidpoint', '曲線中調', -50, 50, 1],
                ] as [keyof typeof camRaw, string, number, number, number][]
              ).map(([key, label, min, max, step]) => (
                <label key={key} className="flex items-center justify-between gap-2">
                  <span className="text-zinc-400 w-20 truncate">{label}</span>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={Number(camRaw[key])}
                    onChange={(e) => updateActiveCameraRaw({ [key]: Number(e.target.value) })}
                    className="flex-1 accent-blue-500"
                  />
                  <span className="font-mono-tabular w-8 text-right text-zinc-200">
                    {Number(camRaw[key]).toFixed(step < 1 ? 1 : 0)}
                  </span>
                </label>
              ))}
            </div>

            <div className="bg-[#18181B] border border-zinc-800 rounded p-2 space-y-1.5 text-[11px]">
              <label className="flex items-center justify-between cursor-pointer">
                <span>非破壞性漸層對應 (Gradient Map)</span>
                <input
                  type="checkbox"
                  checked={camRaw.gradientMapEnabled}
                  onChange={(e) => updateActiveCameraRaw({ gradientMapEnabled: e.target.checked })}
                  className="accent-blue-500"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>孔版印刷疊印 (Risograph)</span>
                <input
                  type="checkbox"
                  checked={camRaw.risographEnabled}
                  onChange={(e) => updateActiveCameraRaw({ risographEnabled: e.target.checked })}
                  className="accent-amber-500"
                />
              </label>
            </div>

            {/* Neural Filters */}
            <div className="space-y-1">
              <div className="text-[11px] font-medium text-zinc-300">神經網路濾鏡 (Neural Filters)</div>
              <div className="grid grid-cols-1 gap-1">
                <button
                  type="button"
                  onClick={() =>
                    addFXToLayer(activeLayer.id, {
                      id: `nf-ct-${Date.now()}`,
                      category: 'ps-neural',
                      effectKey: 'neural-color-transfer',
                      label: '神經色彩轉移 (StyleDNA)',
                      enabled: true,
                      opacity: 100,
                      params: { strength: 75 },
                    })
                  }
                  className="py-1.5 px-2 rounded bg-blue-600/20 border border-blue-500/40 text-blue-300 hover:bg-blue-600/30 text-left text-[11px]"
                >
                  StyleDNA 一鍵色彩統計遷移
                </button>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      addFXToLayer(activeLayer.id, {
                        id: `nf-skin-${Date.now()}`,
                        category: 'ps-neural',
                        effectKey: 'neural-skin-smooth',
                        label: '神經皮膚平滑',
                        enabled: true,
                        opacity: 100,
                        params: { strength: 60 },
                      })
                    }
                    className="py-1 px-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px]"
                  >
                    皮膚平滑
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addFXToLayer(activeLayer.id, {
                        id: `nf-port-${Date.now()}`,
                        category: 'ps-neural',
                        effectKey: 'neural-smart-portrait',
                        label: '智慧肖像打光',
                        enabled: true,
                        opacity: 100,
                        params: { strength: 65 },
                      })
                    }
                    className="py-1 px-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px]"
                  >
                    智慧肖像
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Publishing Typography, Vertical/Ruby, Pages, Master & Preflight */}
        {rightPanelTab === 'typography' && (
          <div className="p-2.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-zinc-200">出版排版與中文直排</span>
              <button
                type="button"
                onClick={addPublishingPage}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px]"
              >
                <Plus className="w-3 h-3" /> 新增頁
              </button>
            </div>

            {/* Multi-page list + Facing Spreads */}
            <div className="flex flex-wrap gap-1">
              {doc.pages.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePageIndex(idx)}
                  className={`px-2 py-1 rounded text-[11px] border ${
                    doc.activePageIndex === idx
                      ? 'bg-blue-600 text-white border-blue-500'
                      : 'bg-[#18181B] text-zinc-300 border-zinc-700 hover:bg-zinc-800'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>

            <div className="bg-[#18181B] border border-zinc-800 rounded p-2 space-y-1.5 text-[11px]">
              <label className="flex items-center justify-between cursor-pointer">
                <span>對開跨頁檢視 (Facing Spreads)</span>
                <input
                  type="checkbox"
                  checked={doc.facingSpreads}
                  onChange={(e) => updatePublishingSettings({ facingSpreads: e.target.checked })}
                  className="accent-blue-500"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>顯示出血線 / 安全框 / 主版頁碼</span>
                <input
                  type="checkbox"
                  checked={viewport.showBleed}
                  onChange={(e) => setViewport({ showBleed: e.target.checked })}
                  className="accent-blue-500"
                />
              </label>
            </div>

            {/* Text Layer Inspector (Vertical Writing + Ruby) */}
            {textLayer?.textData && (
              <div className="bg-[#18181B] border border-zinc-800 rounded p-2 space-y-1.5 text-[11px]">
                <div className="text-zinc-300 font-medium">文字框內容（{textLayer.name}）</div>
                <textarea
                  rows={2}
                  value={textLayer.textData.content}
                  onChange={(e) =>
                    updateLayer(textLayer.id, {
                      textData: { ...textLayer.textData!, content: e.target.value },
                    })
                  }
                  className="w-full bg-zinc-900 border border-zinc-700 rounded p-1.5 text-zinc-100"
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={textLayer.textData.vertical}
                      onChange={(e) =>
                        updateLayer(
                          textLayer.id,
                          { textData: { ...textLayer.textData!, vertical: e.target.checked } },
                          '切換中文直排'
                        )
                      }
                      className="accent-blue-500"
                    />
                    <span>直排中文 (Vertical)</span>
                  </label>
                  <label className="flex items-center gap-1">
                    <span className="text-zinc-400">字級</span>
                    <input
                      type="number"
                      min={12}
                      max={120}
                      value={textLayer.textData.fontSize}
                      onChange={(e) =>
                        updateLayer(textLayer.id, {
                          textData: { ...textLayer.textData!, fontSize: Number(e.target.value) || 24 },
                        })
                      }
                      className="w-14 bg-zinc-900 border border-zinc-700 rounded px-1 py-0.5 font-mono-tabular"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Preflight Panel */}
            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-zinc-300">印前檢查 (Preflight)</div>
              {preflightIssues.map((issue) => (
                <div
                  key={issue.id}
                  className={`p-2 rounded border text-[11px] space-y-0.5 ${
                    issue.severity === 'error'
                      ? 'bg-red-950/30 border-red-800/60 text-red-200'
                      : issue.severity === 'warning'
                        ? 'bg-amber-950/30 border-amber-800/60 text-amber-200'
                        : 'bg-emerald-950/30 border-emerald-800/60 text-emerald-200'
                  }`}
                >
                  <div className="flex items-center gap-1 font-medium">
                    {issue.severity === 'info' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{issue.title}</span>
                  </div>
                  <p className="text-[10px] opacity-80 leading-relaxed">{issue.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Smart Rulers & Guides */}
        {rightPanelTab === 'rulers' && (
          <div className="p-2.5 space-y-2 text-xs">
            <div className="font-semibold text-zinc-200">智慧尺規與透視吸附</div>
            <div className="grid grid-cols-1 gap-1">
              {(
                [
                  ['none', '關閉智慧尺規'],
                  ['perspective-1pt', '一點透視尺規 (1-Point)'],
                  ['perspective-2pt', '兩點透視尺規 (2-Point)'],
                  ['perspective-3pt', '三點透視尺規 (3-Point)'],
                  ['symmetry-vertical', '垂直對稱尺規 (Symmetry)'],
                  ['symmetry-radial', '六向放射對稱尺規 (Radial)'],
                  ['fisheye', '魚眼廣角透視尺規 (Fisheye)'],
                ] as [RulerMode, string][]
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setRulerMode(mode)}
                  className={`px-2.5 py-1.5 rounded border text-left text-[11px] ${
                    viewport.rulerMode === mode
                      ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                      : 'bg-[#18181B] border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="pt-2 border-t border-zinc-800 space-y-1.5 text-[11px]">
              <label className="flex items-center justify-between cursor-pointer">
                <span>顯示畫布單位尺規</span>
                <input type="checkbox" checked={viewport.showRulers} onChange={(e) => setViewport({ showRulers: e.target.checked })} className="accent-blue-500" />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>顯示輔助格線</span>
                <input type="checkbox" checked={viewport.showGrid} onChange={(e) => setViewport({ showGrid: e.target.checked })} className="accent-blue-500" />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>智慧對齊導線 (Smart Guides)</span>
                <input type="checkbox" checked={viewport.smartGuides} onChange={(e) => setViewport({ smartGuides: e.target.checked })} className="accent-blue-500" />
              </label>
            </div>
          </div>
        )}

        {/* Tab 6: Branching History Tree */}
        {rightPanelTab === 'history' && (
          <div className="p-2.5 space-y-1.5 text-xs">
            <div className="font-semibold text-zinc-200">歷史紀錄樹（點選回溯分支）</div>
            <div className="space-y-1 max-h-64 overflow-y-auto studio-scroll">
              {doc.historyNodes.map((node, i) => {
                const isCurrent = node.id === doc.currentHistoryId;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => jumpToHistoryNode(node.id)}
                    className={`w-full text-left px-2 py-1.5 rounded border flex items-center justify-between gap-2 text-[11px] ${
                      isCurrent
                        ? 'bg-blue-600/25 border-blue-500 text-white font-medium'
                        : 'bg-[#18181B] border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    <span className="truncate">
                      {i + 1}. {node.label}
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono-tabular shrink-0">
                      {node.timestamp}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
