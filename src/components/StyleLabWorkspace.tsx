import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ImagePlus,
  Layers,
  Palette,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import {
  createBuiltInSampleReferences,
  processUploadedReferenceImage,
} from '../core/aiEngine';
import { exportStyleRecipe, parseImportedStudioFile } from '../core/fileIOEngine';
import type { StyleDimensionWeights } from '../types/studio';

const DIMENSION_LABELS: { key: keyof StyleDimensionWeights; label: string; group: 'visual' | 'semantic' }[] = [
  { key: 'hueGamut', label: '色相與色域', group: 'visual' },
  { key: 'valueContrast', label: '明度與對比', group: 'visual' },
  { key: 'compositionWhitespace', label: '構圖與留白', group: 'visual' },
  { key: 'brushTexture', label: '筆觸與紋理', group: 'visual' },
  { key: 'lightingMood', label: '光影與氛圍', group: 'visual' },
  { key: 'semanticBackground', label: '語義：背景', group: 'semantic' },
  { key: 'semanticPerson', label: '語義：人物', group: 'semantic' },
  { key: 'semanticEvent', label: '語義：事件', group: 'semantic' },
  { key: 'semanticObject', label: '語義：物件', group: 'semantic' },
];

export const StyleLabWorkspace: React.FC = () => {
  const styleReferences = useStudioStore((s) => s.styleReferences);
  const styleCommonGenes = useStudioStore((s) => s.styleCommonGenes);
  const styleConflicts = useStudioStore((s) => s.styleConflicts);
  const styleQuestions = useStudioStore((s) => s.styleQuestions);
  const masterStyleDNA = useStudioStore((s) => s.masterStyleDNA);
  const styleLimitNotice = useStudioStore((s) => s.styleLimitNotice);
  const colorwayVariants = useStudioStore((s) => s.colorwayVariants);

  const addStyleReferences = useStudioStore((s) => s.addStyleReferences);
  const removeStyleReference = useStudioStore((s) => s.removeStyleReference);
  const updateStyleReference = useStudioStore((s) => s.updateStyleReference);
  const runStyleCrossAnalysis = useStudioStore((s) => s.runStyleCrossAnalysis);
  const updateStyleQuestion = useStudioStore((s) => s.updateStyleQuestion);
  const synthesizeStyleDNA = useStudioStore((s) => s.synthesizeStyleDNA);
  const loadStyleDNA = useStudioStore((s) => s.loadStyleDNA);
  const applyColorwayToSwatches = useStudioStore((s) => s.applyColorwayToSwatches);
  const setStyleLabExpanded = useStudioStore((s) => s.setStyleLabExpanded);
  const setForegroundColor = useStudioStore((s) => s.setForegroundColor);
  const updateActiveCameraRaw = useStudioStore((s) => s.updateActiveCameraRaw);
  const showToast = useStudioStore((s) => s.showToast);

  const [selectedRefId, setSelectedRefId] = useState<string | null>(null);
  const [dnaName, setDnaName] = useState('浮世印象電影感 DNA');
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);

  const imgInputRef = useRef<HTMLInputElement>(null);
  const styleImportRef = useRef<HTMLInputElement>(null);

  const activeRef =
    styleReferences.find((r) => r.id === selectedRefId) || styleReferences[0] || null;

  const handleLoadBuiltInSamples = () => {
    const samples = createBuiltInSampleReferences();
    addStyleReferences(samples);
    setSelectedRefId(samples[0].id);
    setTimeout(() => {
      useStudioStore.getState().runStyleCrossAnalysis();
    }, 30);
    showToast('已載入 4 張內建高擬真風格範例圖並完成 K-Means 色票萃取');
  };

  const handleUploadImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsLoadingFiles(true);
    try {
      const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
      const processed = await Promise.all(list.map((f) => processUploadedReferenceImage(f)));
      addStyleReferences(processed);
      if (processed[0]) setSelectedRefId(processed[0].id);
      setTimeout(() => {
        useStudioStore.getState().runStyleCrossAnalysis();
      }, 30);
    } catch (err) {
      showToast(`導入參考圖失敗：${err instanceof Error ? err.message : '未知錯誤'}`);
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleImportStyleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await parseImportedStudioFile(file);
      if (res.styleDNA) {
        loadStyleDNA(res.styleDNA);
      } else {
        showToast('檔案中找不到有效的 .style 配方資料');
      }
    } catch {
      showToast('匯入 .style 配方失敗');
    }
    e.target.value = '';
  };

  const handleApplyGradientMapFromDNA = () => {
    if (!masterStyleDNA) return;
    updateActiveCameraRaw({
      gradientMapEnabled: true,
      gradientMapColors: masterStyleDNA.fullPalette.slice(0, 4),
    });
    showToast('已將 MasterStyleDNA 綁定至非破壞性漸層對應調整圖層');
  };

  const handleApplyRisographFromDNA = () => {
    if (!masterStyleDNA) return;
    updateActiveCameraRaw({
      risographEnabled: true,
      risographSpotColors: [
        masterStyleDNA.primaryColors[1] || '#2563EB',
        masterStyleDNA.primaryColors[2] || '#F97316',
      ],
      risographOffset: 4,
    });
    showToast('已啟用雙色孔版 Risograph 疊印模擬');
  };

  return (
    <section
      aria-label="1–15 圖風格萃取室"
      className="w-full h-full bg-[#18181B] border-r border-zinc-800 flex flex-col overflow-hidden"
    >
      <input
        ref={imgInputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={(e) => {
          void handleUploadImages(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={styleImportRef}
        type="file"
        accept=".style,.json"
        onChange={handleImportStyleFile}
        className="hidden"
      />

      {/* Top Header */}
      <div className="px-4 py-2.5 bg-[#1F1F24] border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-blue-400" />
          <h2 className="text-sm font-semibold text-zinc-100">
            Coloroox 1–15 圖模組化風格萃取室
          </h2>
          <span className="text-xs font-mono-tabular text-zinc-400">
            ({styleReferences.length}/15 張)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleLoadBuiltInSamples}
            className="px-2.5 py-1.5 rounded-md bg-blue-600/20 border border-blue-500/40 text-blue-300 hover:bg-blue-600/30 text-xs font-medium flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>一鍵載入 4 張範例圖</span>
          </button>
          <button
            type="button"
            onClick={() => imgInputRef.current?.click()}
            disabled={isLoadingFiles}
            className="px-2.5 py-1.5 rounded-md bg-[#27272A] border border-zinc-700 text-zinc-200 hover:bg-zinc-700 text-xs font-medium flex items-center gap-1.5"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>{isLoadingFiles ? '壓縮萃取中...' : '批次導入參考圖'}</span>
          </button>
          <button
            type="button"
            onClick={() => styleImportRef.current?.click()}
            className="px-2.5 py-1.5 rounded-md bg-[#27272A] border border-zinc-700 text-zinc-300 hover:bg-zinc-700 text-xs font-medium flex items-center gap-1"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>匯入 .style</span>
          </button>
          {masterStyleDNA && (
            <button
              type="button"
              onClick={() => void exportStyleRecipe(masterStyleDNA)}
              className="px-2.5 py-1.5 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 text-xs font-medium flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>匯出 .style</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setStyleLabExpanded(false)}
            aria-label="收合風格萃取室回到畫布"
            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {styleLimitNotice && (
        <div className="px-4 py-2 bg-amber-500/15 border-b border-amber-500/30 text-amber-300 text-xs">
          {styleLimitNotice}
        </div>
      )}

      {/* Body Grid */}
      <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Column 1: 1-15 Reference Mixer Deck (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
              參考圖風格混音台（前端 512px 壓縮 + K-Means 萃取）
            </h3>
            {styleReferences.length > 0 && (
              <button
                type="button"
                onClick={runStyleCrossAnalysis}
                className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>重新交叉分析</span>
              </button>
            )}
          </div>

          {styleReferences.length === 0 ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleUploadImages(e.dataTransfer.files);
              }}
              className="border border-dashed border-zinc-700 rounded-xl p-6 text-center bg-[#202026] flex flex-col items-center gap-3"
            >
              <ImagePlus className="w-8 h-8 text-zinc-500" />
              <div>
                <p className="text-sm font-medium text-zinc-200">
                  拖曳 1–15 張參考圖至此，或載入內建 4 張藝術範例
                </p>
                <p className="text-xs text-zinc-400 mt-1">
                  系統將即時於瀏覽器執行 K-Means 色票、明度對比、構圖與 4D 語義權重萃取
                </p>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <button
                  type="button"
                  onClick={handleLoadBuiltInSamples}
                  className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
                >
                  載入 4 張內建範例圖
                </button>
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-md bg-zinc-700 hover:bg-zinc-600 text-zinc-100 text-xs font-medium"
                >
                  選擇本機圖片
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {styleReferences.map((ref) => {
                const isSelected = activeRef?.id === ref.id;
                return (
                  <div
                    key={ref.id}
                    onClick={() => setSelectedRefId(ref.id)}
                    className={`rounded-lg border p-2.5 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#27272E] border-blue-500'
                        : 'bg-[#202026] border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <span className="text-xs font-medium text-zinc-100 truncate">
                        {ref.name}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeStyleReference(ref.id);
                        }}
                        aria-label={`移除 ${ref.name}`}
                        className="text-zinc-500 hover:text-red-400 p-0.5 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <img
                        src={ref.thumbnailDataUrl}
                        alt={ref.name}
                        className="w-16 h-11 object-cover rounded border border-zinc-700 shrink-0"
                      />
                      <div className="flex-1 min-w-0 grid grid-cols-3 gap-1">
                        {ref.extractedPalette.slice(0, 6).map((hex, i) => (
                          <button
                            key={`${ref.id}-sw-${i}`}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setForegroundColor(hex);
                            }}
                            title={`吸取 ${hex}`}
                            style={{ backgroundColor: hex }}
                            className="h-4 rounded-sm border border-white/15"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ref.enabled}
                          onChange={(e) =>
                            updateStyleReference(ref.id, { enabled: e.target.checked })
                          }
                          className="accent-blue-500"
                        />
                        <span>啟用權重</span>
                      </label>
                      <span className="font-mono-tabular text-zinc-200">{ref.weight}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={ref.weight}
                      onChange={(e) =>
                        updateStyleReference(ref.id, { weight: Number(e.target.value) })
                      }
                      aria-label={`${ref.name} 混合權重`}
                      className="w-full h-1.5 mt-1 accent-blue-500"
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* Selected Reference 6-Dimension + 4D Semantic Matrix */}
          {activeRef && (
            <div className="bg-[#202026] border border-zinc-800 rounded-xl p-3">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-zinc-200">
                  精細維度與 4D 語義矩陣：{activeRef.name}
                </h4>
                <span className="text-[11px] font-mono-tabular text-zinc-400">
                  明度 {Math.round(activeRef.avgLuminance * 100)}% · 對比 {Math.round(activeRef.contrastScore * 100)}%
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                {DIMENSION_LABELS.map((dim) => (
                  <div key={dim.key} className="flex flex-col gap-0.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={dim.group === 'semantic' ? 'text-amber-300/90' : 'text-zinc-300'}>
                        {dim.label}
                      </span>
                      <span className="font-mono-tabular text-zinc-400">
                        {activeRef.dimensions[dim.key]}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={activeRef.dimensions[dim.key]}
                      onChange={(e) =>
                        updateStyleReference(activeRef.id, {
                          dimensions: {
                            ...activeRef.dimensions,
                            [dim.key]: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full h-1 accent-blue-500"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Column 2: Cross-Image Conflict Analysis & Interactive Q&A (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-3">
          <div className="bg-[#202026] border border-zinc-800 rounded-xl p-3.5">
            <h3 className="text-xs font-semibold text-zinc-200 mb-2">
              跨圖共同基因與衝突診斷
            </h3>
            {styleCommonGenes.length === 0 ? (
              <p className="text-xs text-zinc-400 leading-relaxed">
                導入或載入範例圖後，系統會自動計算多圖之間的色溫、對比與筆觸衝突，並產生互動決策題。
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                <div>
                  <div className="text-[11px] font-medium text-emerald-400 mb-1">共同風格基因</div>
                  <ul className="space-y-1 text-zinc-300">
                    {styleCommonGenes.map((g, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {styleConflicts.length > 0 && (
                  <div className="pt-2 border-t border-zinc-800">
                    <div className="text-[11px] font-medium text-amber-400 mb-1">偵測到風格張力</div>
                    <ul className="space-y-1 text-zinc-300">
                      {styleConflicts.map((c, i) => (
                        <li key={i} className="text-[11px] text-amber-200/90">
                          • {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Interactive Q&A Cards */}
          <div className="space-y-2.5">
            {styleQuestions.map((q) => (
              <div key={q.id} className="bg-[#202026] border border-zinc-800 rounded-xl p-3">
                <div className="text-xs font-semibold text-zinc-100">{q.title}</div>
                <p className="text-[11px] text-zinc-400 mt-0.5">{q.conflictSummary}</p>
                <div className="mt-2 space-y-1">
                  {q.options.map((opt) => {
                    const selected = q.selectedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateStyleQuestion(q.id, opt.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs border transition-colors ${
                          selected
                            ? 'bg-blue-600/20 border-blue-500 text-blue-200 font-medium'
                            : 'bg-[#18181B] border-zinc-800 text-zinc-300 hover:border-zinc-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={q.customNote}
                  onChange={(e) => updateStyleQuestion(q.id, q.selectedOptionId, e.target.value)}
                  placeholder="可選：補充自訂風格備註..."
                  className="mt-2 w-full px-2.5 py-1.5 rounded-md bg-[#18181B] border border-zinc-800 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Column 3: Synthesize MasterStyleDNA + 60-30-10 Colorway Wall (3 cols) */}
        <div className="lg:col-span-3 flex flex-col gap-3">
          <div className="bg-[#202026] border border-zinc-800 rounded-xl p-3.5 space-y-2.5">
            <h3 className="text-xs font-semibold text-zinc-100">合成 MasterStyleDNA</h3>
            <input
              type="text"
              value={dnaName}
              onChange={(e) => setDnaName(e.target.value)}
              aria-label="風格 DNA 名稱"
              className="w-full px-2.5 py-1.5 rounded-md bg-[#18181B] border border-zinc-700 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={() => synthesizeStyleDNA(dnaName)}
              className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>合成並同步至全畫布</span>
            </button>

            {masterStyleDNA && (
              <div className="pt-2.5 border-t border-zinc-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-200 truncate">{masterStyleDNA.name}</span>
                  <span className="text-[11px] font-mono-tabular text-blue-400">
                    OKLCH H:{masterStyleDNA.oklchAnchor.h}°
                  </span>
                </div>
                {/* 60-30-10 proportion bar */}
                <div className="h-6 rounded-md overflow-hidden flex border border-zinc-700">
                  <div
                    style={{ width: '60%', backgroundColor: masterStyleDNA.primaryColors[0] }}
                    title={`60% 主色 ${masterStyleDNA.primaryColors[0]}`}
                  />
                  <div
                    style={{ width: '30%', backgroundColor: masterStyleDNA.primaryColors[1] }}
                    title={`30% 輔色 ${masterStyleDNA.primaryColors[1]}`}
                  />
                  <div
                    style={{ width: '10%', backgroundColor: masterStyleDNA.primaryColors[2] }}
                    title={`10% 點綴色 ${masterStyleDNA.primaryColors[2]}`}
                  />
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {masterStyleDNA.fullPalette.slice(0, 8).map((hex, i) => (
                    <button
                      key={`dna-sw-${i}`}
                      type="button"
                      onClick={() => setForegroundColor(hex)}
                      style={{ backgroundColor: hex }}
                      title={hex}
                      className="h-6 rounded border border-white/10"
                    />
                  ))}
                </div>
                <div className="text-[11px] text-zinc-400 space-y-0.5">
                  <div>光影：{masterStyleDNA.lightingMood}</div>
                  <div>質地：{masterStyleDNA.textureProfile}</div>
                </div>
                <div className="grid grid-cols-1 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={handleApplyGradientMapFromDNA}
                    className="w-full py-1.5 px-2 rounded bg-[#27272A] hover:bg-zinc-700 border border-zinc-700 text-[11px] text-zinc-200 flex items-center justify-center gap-1.5"
                  >
                    <Layers className="w-3.5 h-3.5 text-blue-400" />
                    <span>套用為非破壞性漸層對應</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyRisographFromDNA}
                    className="w-full py-1.5 px-2 rounded bg-[#27272A] hover:bg-zinc-700 border border-zinc-700 text-[11px] text-zinc-200"
                  >
                    一鍵模擬雙色孔版 Risograph
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 60-30-10 Colorway Variants Wall */}
          <div className="bg-[#202026] border border-zinc-800 rounded-xl p-3 space-y-2">
            <h4 className="text-xs font-semibold text-zinc-200">
              60-30-10 配色方案預覽牆
            </h4>
            <div className="space-y-2">
              {colorwayVariants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => applyColorwayToSwatches(variant)}
                  className="w-full text-left p-2 rounded-lg bg-[#18181B] border border-zinc-800 hover:border-blue-500/60 transition-colors"
                >
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="font-medium text-zinc-200">{variant.name}</span>
                    <span className="text-zinc-500">{variant.rule}</span>
                  </div>
                  <div className="h-4 rounded overflow-hidden flex border border-zinc-700/70">
                    <div style={{ width: '60%', backgroundColor: variant.dominant60 }} />
                    <div style={{ width: '30%', backgroundColor: variant.secondary30 }} />
                    <div style={{ width: '10%', backgroundColor: variant.accent10 }} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
