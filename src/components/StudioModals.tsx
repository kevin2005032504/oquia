import React, { useEffect, useState } from 'react';
import {
  Check,
  Cpu,
  Download,
  FilePlus,
  Link2,
  Link2Off,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import {
  computeWorkingDimensions,
  DOCUMENT_PRESETS,
  pixelsToUnit,
  unitToPixels,
} from '../core/dpiEngine';
import {
  exportDocumentAsClx,
  exportDocumentAsPdfOrAi,
  exportDocumentAsPsd,
  exportDocumentAsSvg,
  exportRasterWithTrueDpi,
} from '../core/fileIOEngine';
import { getCompositeCanvas } from '../core/canvasBridge';
import type { ColorMode, DocumentUnit } from '../types/studio';

export const StudioModals: React.FC = () => {
  const activeModal = useStudioStore((s) => s.activeModal);
  const setActiveModal = useStudioStore((s) => s.setActiveModal);

  if (activeModal === 'new-doc') return <NewDocumentModal onClose={() => setActiveModal('none')} />;
  if (activeModal === 'resize-doc') return <ResizeDocumentModal onClose={() => setActiveModal('none')} />;
  if (activeModal === 'export') return <ExportDocumentModal onClose={() => setActiveModal('none')} />;
  if (activeModal === 'ai-settings') return <AISettingsModal onClose={() => setActiveModal('none')} />;
  return null;
};

/* ============================================================================
   1. New Document Modal (A4/A3/B2 300 DPI, Social, Web, Publishing Spreads)
============================================================================ */
const NewDocumentModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const createDocument = useStudioStore((s) => s.createDocument);

  const [name, setName] = useState('A4_專業海報設計');
  const [unit, setUnit] = useState<DocumentUnit>('mm');
  const [widthVal, setWidthVal] = useState(210);
  const [heightVal, setHeightVal] = useState(297);
  const [dpi, setDpi] = useState(300);
  const [colorMode, setColorMode] = useState<ColorMode>('CMYK');
  const [bleedMm, setBleedMm] = useState(3);
  const [backgroundColor, setBackgroundColor] = useState('#FFFFFF');
  const [facingSpreads, setFacingSpreads] = useState(false);

  const rawPxW = unitToPixels(widthVal, unit, dpi);
  const rawPxH = unitToPixels(heightVal, unit, dpi);
  const working = computeWorkingDimensions(rawPxW, rawPxH, 1800);

  const handleSelectPreset = (presetId: string) => {
    const p = DOCUMENT_PRESETS.find((item) => item.id === presetId);
    if (!p) return;
    setName(p.name.replace(/\s*\(.+\)/, ''));
    setUnit(p.unit);
    setWidthVal(p.width);
    setHeightVal(p.height);
    setDpi(p.dpi);
    setColorMode(p.colorMode);
    setBleedMm(p.bleedMm);
    setFacingSpreads(!!p.facingSpreads);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createDocument({
      name,
      width: working.workWidth,
      height: working.workHeight,
      dpi,
      unit,
      colorMode,
      bleedMm,
      backgroundColor,
      facingSpreads,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="新建空白文件與印前規格"
        className="w-full max-w-3xl bg-[#18181B] border border-zinc-700 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        <div className="px-4 py-3 bg-[#202026] border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FilePlus className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-zinc-100">新建文件與 DPI 規格</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉新建文件視窗"
            className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Presets Column */}
          <div className="md:col-span-5 space-y-2 border-r border-zinc-800 pr-3">
            <h3 className="text-xs font-semibold text-zinc-400">常用專業預設</h3>
            <div className="space-y-1.5">
              {DOCUMENT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className="w-full text-left px-3 py-2 rounded-lg bg-[#202026] hover:bg-zinc-800 border border-zinc-800 hover:border-blue-500/50 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-zinc-100">
                    <span>{p.name}</span>
                    <span className="text-[10px] text-zinc-400">{p.category}</span>
                  </div>
                  <div className="text-[11px] font-mono-tabular text-zinc-400 mt-0.5">
                    {p.width}×{p.height} {p.unit} · {p.dpi} DPI · {p.colorMode}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Spec Column */}
          <div className="md:col-span-7 space-y-3 text-xs">
            <div>
              <label className="block text-zinc-400 mb-1">文件名稱</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-md bg-[#27272A] border border-zinc-700 text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-zinc-400 mb-1">寬度</label>
                <input
                  type="number"
                  step="any"
                  min={1}
                  value={widthVal}
                  onChange={(e) => setWidthVal(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-md bg-[#27272A] border border-zinc-700 font-mono-tabular text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">高度</label>
                <input
                  type="number"
                  step="any"
                  min={1}
                  value={heightVal}
                  onChange={(e) => setHeightVal(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-md bg-[#27272A] border border-zinc-700 font-mono-tabular text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">實體單位</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as DocumentUnit)}
                  className="w-full px-2 py-1.5 rounded-md bg-[#27272A] border border-zinc-700 text-zinc-100"
                >
                  <option value="px">像素 (px)</option>
                  <option value="mm">公釐 (mm)</option>
                  <option value="cm">公分 (cm)</option>
                  <option value="in">英吋 (in)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-zinc-400 mb-1">解析度 (DPI)</label>
                <input
                  type="number"
                  min={72}
                  max={600}
                  value={dpi}
                  onChange={(e) => setDpi(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-md bg-[#27272A] border border-zinc-700 font-mono-tabular text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">色彩模式</label>
                <select
                  value={colorMode}
                  onChange={(e) => setColorMode(e.target.value as ColorMode)}
                  className="w-full px-2 py-1.5 rounded-md bg-[#27272A] border border-zinc-700 text-zinc-100"
                >
                  <option value="RGB">RGB 螢幕色彩</option>
                  <option value="CMYK">CMYK 印前色彩</option>
                </select>
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">出血線 (mm)</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={bleedMm}
                  onChange={(e) => setBleedMm(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-md bg-[#27272A] border border-zinc-700 font-mono-tabular text-zinc-100"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <label className="flex items-center gap-2 text-zinc-300">
                <span>畫布底色</span>
                <input
                  type="color"
                  value={backgroundColor}
                  onChange={(e) => setBackgroundColor(e.target.value)}
                  className="w-8 h-6 rounded bg-transparent cursor-pointer"
                />
                <span className="font-mono-tabular text-zinc-400">{backgroundColor}</span>
              </label>

              <label className="flex items-center gap-2 text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={facingSpreads}
                  onChange={(e) => setFacingSpreads(e.target.checked)}
                  className="accent-blue-500"
                />
                <span>啟用出版對開跨頁</span>
              </label>
            </div>

            {/* Real-time DPI Pixel Calculation Box */}
            <div className="p-3 rounded-lg bg-[#202026] border border-zinc-800 space-y-1">
              <div className="flex justify-between text-zinc-300">
                <span>實體印刷目標像素：</span>
                <span className="font-mono-tabular font-semibold text-blue-400">
                  {rawPxW} × {rawPxH} px ({dpi} DPI)
                </span>
              </div>
              <div className="flex justify-between text-zinc-400 text-[11px]">
                <span>即時互動工作緩衝：</span>
                <span className="font-mono-tabular">
                  {working.workWidth} × {working.workHeight} px（匯出自動寫入 {dpi} DPI 標頭）
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>建立空白文件</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ============================================================================
   2. Resize Image / Canvas / DPI Modal (with Aspect Lock & Resample Toggle)
============================================================================ */
const ResizeDocumentModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const documents = useStudioStore((s) => s.documents);
  const activeDocId = useStudioStore((s) => s.activeDocId);
  const resizeActiveDocument = useStudioStore((s) => s.resizeActiveDocument);
  const doc = documents.find((d) => d.id === activeDocId) || documents[0];

  const [width, setWidth] = useState(doc.width);
  const [height, setHeight] = useState(doc.height);
  const [dpi, setDpi] = useState(doc.dpi);
  const [lockAspect, setLockAspect] = useState(true);
  const [resample, setResample] = useState(true);
  const ratio = doc.width / Math.max(1, doc.height);

  useEffect(() => {
    setWidth(doc.width);
    setHeight(doc.height);
    setDpi(doc.dpi);
  }, [doc.id, doc.width, doc.height, doc.dpi]);

  const handleWidthChange = (nextW: number) => {
    setWidth(nextW);
    if (lockAspect && nextW > 0) setHeight(Math.round(nextW / ratio));
  };

  const handleHeightChange = (nextH: number) => {
    setHeight(nextH);
    if (lockAspect && nextH > 0) setWidth(Math.round(nextH * ratio));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    resizeActiveDocument({ width, height, dpi, resample });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="調整影像尺寸、畫布與 DPI"
        className="w-full max-w-md bg-[#18181B] border border-zinc-700 rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 bg-[#202026] border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-zinc-100">調整影像尺寸 / 畫布 / DPI</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="關閉" className="p-1 text-zinc-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
          <div className="grid grid-cols-11 gap-2 items-end">
            <div className="col-span-5">
              <label className="block text-zinc-400 mb-1">寬度 (px)</label>
              <input
                type="number"
                min={64}
                max={8000}
                value={width}
                onChange={(e) => handleWidthChange(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded bg-[#27272A] border border-zinc-700 font-mono-tabular text-zinc-100"
              />
            </div>
            <div className="col-span-1 flex justify-center pb-1.5">
              <button
                type="button"
                onClick={() => setLockAspect((v) => !v)}
                aria-label="切換長寬比鎖定"
                className={`p-1 rounded ${lockAspect ? 'text-blue-400' : 'text-zinc-500'}`}
              >
                {lockAspect ? <Link2 className="w-4 h-4" /> : <Link2Off className="w-4 h-4" />}
              </button>
            </div>
            <div className="col-span-5">
              <label className="block text-zinc-400 mb-1">高度 (px)</label>
              <input
                type="number"
                min={64}
                max={8000}
                value={height}
                onChange={(e) => handleHeightChange(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded bg-[#27272A] border border-zinc-700 font-mono-tabular text-zinc-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 mb-1">列印解析度 (DPI)</label>
            <input
              type="number"
              min={72}
              max={600}
              value={dpi}
              onChange={(e) => setDpi(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded bg-[#27272A] border border-zinc-700 font-mono-tabular text-zinc-100"
            />
          </div>

          <label className="flex items-center gap-2 text-zinc-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={resample}
              onChange={(e) => setResample(e.target.checked)}
              className="accent-blue-500"
            />
            <span>重新取樣 (Resample) — 等比縮放現有向量與內容</span>
          </label>

          <div className="p-2.5 rounded-lg bg-[#202026] border border-zinc-800 text-[11px] font-mono-tabular text-zinc-400">
            換算實體尺寸：{pixelsToUnit(width, 'mm', dpi)} × {pixelsToUnit(height, 'mm', dpi)} mm ({dpi} DPI)
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded bg-zinc-800 text-zinc-300">
              取消
            </button>
            <button type="submit" className="px-4 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold">
              套用尺寸
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ============================================================================
   3. Multi-Format Export Modal (PSD, SVG, PDF/X, AI-PDF, CLX, True-DPI PNG/JPG/WebP)
============================================================================ */
const ExportDocumentModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const documents = useStudioStore((s) => s.documents);
  const activeDocId = useStudioStore((s) => s.activeDocId);
  const masterStyleDNA = useStudioStore((s) => s.masterStyleDNA);
  const showToast = useStudioStore((s) => s.showToast);

  const doc = documents.find((d) => d.id === activeDocId) || documents[0];
  const [format, setFormat] = useState<'png' | 'jpg' | 'webp' | 'psd' | 'svg' | 'pdf' | 'ai' | 'clx'>('png');
  const [targetDpi, setTargetDpi] = useState(doc.dpi);
  const [includeBleed, setIncludeBleed] = useState(doc.bleedMm > 0);
  const [includeCropMarks, setIncludeCropMarks] = useState(true);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const composite = getCompositeCanvas();
      if (format === 'psd') {
        const bytes = await exportDocumentAsPsd(doc);
        showToast(`已匯出多圖層原生 .psd（${Math.round(bytes / 1024)} KB）`);
      } else if (format === 'svg') {
        const bytes = exportDocumentAsSvg(doc);
        showToast(`已匯出可編輯向量 .svg（${Math.round(bytes / 1024)} KB）`);
      } else if (format === 'clx') {
        const bytes = await exportDocumentAsClx(doc, masterStyleDNA);
        showToast(`已匯出無損專案封裝 .clx（${Math.round(bytes / 1024)} KB）`);
      } else if (format === 'pdf' || format === 'ai') {
        if (!composite) throw new Error('畫布尚未就緒');
        const bytes = await exportDocumentAsPdfOrAi(doc, composite, {
          includeBleed,
          includeCropMarks,
          aiCompatible: format === 'ai',
        });
        showToast(`已匯出印前標準 .${format}（含裁切線與出血，${Math.round(bytes / 1024)} KB）`);
      } else {
        if (!composite) throw new Error('畫布尚未就緒');
        const res = await exportRasterWithTrueDpi(composite, format, targetDpi, doc.name);
        showToast(
          `已匯出 ${format.toUpperCase()}（真實寫入 ${res.dpi} DPI 標頭 · ${Math.round(res.sizeBytes / 1024)} KB）`
        );
      }
      onClose();
    } catch (err) {
      showToast(`匯出失敗：${err instanceof Error ? err.message : '未知錯誤'}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="多格式專業輸出中心"
        className="w-full max-w-lg bg-[#18181B] border border-zinc-700 rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 bg-[#202026] border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Download className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-zinc-100">全領域多格式輸出中心</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="關閉" className="p-1 text-zinc-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'png', label: 'PNG (真 DPI)' },
              { id: 'jpg', label: 'JPEG (APP0)' },
              { id: 'webp', label: 'WebP 網路' },
              { id: 'psd', label: 'PSD 多圖層' },
              { id: 'svg', label: 'SVG 向量' },
              { id: 'pdf', label: 'PDF/X 印刷' },
              { id: 'ai', label: 'AI 相容檔' },
              { id: 'clx', label: 'CLX 專案檔' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFormat(f.id as typeof format)}
                className={`py-2 px-2 rounded-lg border font-medium transition-colors ${
                  format === f.id
                    ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                    : 'bg-[#202026] border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {(format === 'png' || format === 'jpg') && (
            <div>
              <label className="block text-zinc-400 mb-1">寫入二進位實體解析度 (DPI)</label>
              <input
                type="number"
                min={72}
                max={600}
                value={targetDpi}
                onChange={(e) => setTargetDpi(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded bg-[#27272A] border border-zinc-700 font-mono-tabular text-zinc-100"
              />
              <p className="text-[11px] text-zinc-500 mt-1">
                自動寫入 PNG pHYs 或 JPEG JFIF APP0 實體單位標頭，Photoshop / Illustrator 可精準識別。
              </p>
            </div>
          )}

          {(format === 'pdf' || format === 'ai') && (
            <div className="space-y-2 p-3 rounded-lg bg-[#202026] border border-zinc-800">
              <label className="flex items-center gap-2 text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBleed}
                  onChange={(e) => setIncludeBleed(e.target.checked)}
                  className="accent-blue-500"
                />
                <span>包含出血延伸區域 ({doc.bleedMm} mm)</span>
              </label>
              <label className="flex items-center gap-2 text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCropMarks}
                  onChange={(e) => setIncludeCropMarks(e.target.checked)}
                  className="accent-blue-500"
                />
                <span>輸出印前四角裁切線 (Crop Marks)</span>
              </label>
            </div>
          )}

          <div className="p-2.5 rounded-lg bg-[#202026] border border-zinc-800 font-mono-tabular text-[11px] text-zinc-400 flex justify-between">
            <span>{doc.name}.{format}</span>
            <span>{doc.width}×{doc.height}px · {doc.layers.length} 圖層</span>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300">
              取消
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExport()}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>{exporting ? '封裝輸出中...' : `匯出 .${format.toUpperCase()}`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. AI Engine Settings Modal (Offline High-Fidelity Engine vs Cloud Proxy Mode)
============================================================================ */
const AISettingsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const aiConfig = useStudioStore((s) => s.aiConfig);
  const setAIConfig = useStudioStore((s) => s.setAIConfig);
  const showToast = useStudioStore((s) => s.showToast);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="AI 運算與風格引擎設定"
        className="w-full max-w-md bg-[#18181B] border border-zinc-700 rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 bg-[#202026] border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-zinc-100">AI 運算模式與風格引擎設定</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="關閉" className="p-1 text-zinc-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs">
          <div className="space-y-2">
            <label className="block text-zinc-400 font-medium">運算引擎模式</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAIConfig({ mode: 'offline-mock' })}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  aiConfig.mode === 'offline-mock'
                    ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                    : 'bg-[#202026] border-zinc-800 text-zinc-300'
                }`}
              >
                <div className="font-semibold">離線高擬真演算法</div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  純本地像素與 K-Means / 色彩光譜引擎，斷網也能 100% 運作
                </div>
              </button>
              <button
                type="button"
                onClick={() => setAIConfig({ mode: 'cloud-api' })}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  aiConfig.mode === 'cloud-api'
                    ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                    : 'bg-[#202026] border-zinc-800 text-zinc-300'
                }`}
              >
                <div className="font-semibold">雲端代理加速模式</div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  透過伺服器端安全代理呼叫雲端生成管線，自動降級回本地演算法
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 mb-1">風格推理模型組態</label>
            <select
              value={aiConfig.model}
              onChange={(e) => setAIConfig({ model: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded bg-[#27272A] border border-zinc-700 text-zinc-100"
            >
              <option value="coloroox-spectral-v3">Coloroox Spectral v3（色彩與構圖優先）</option>
              <option value="gemini-2.5-flash">雲端快速推理管線（低延遲）</option>
              <option value="gemini-2.5-pro">雲端精細風格分析管線（高解析）</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={aiConfig.preserveStyleDNA}
              onChange={(e) => setAIConfig({ preserveStyleDNA: e.target.checked })}
              className="accent-blue-500"
            />
            <span>所有智慧去背、線稿上色與批次生成強制鎖定 MasterStyleDNA</span>
          </label>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => {
                showToast(
                  `已切換為「${aiConfig.mode === 'offline-mock' ? '離線高擬真演算法' : '雲端代理加速'}」引擎`
                );
                onClose();
              }}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold"
            >
              套用設定
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
