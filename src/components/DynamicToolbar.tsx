import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Blend,
  Brush,
  Circle,
  Crop,
  Droplet,
  Eraser,
  EyeOff,
  Frame,
  Grid,
  Hand,
  Hexagon,
  Lasso,
  Link2,
  Magnet,
  MessageSquare,
  MousePointer,
  MousePointer2,
  PaintBucket,
  PenTool,
  Pipette,
  RotateCw,
  Scissors,
  Search,
  Sparkles,
  Spline,
  Square,
  Stamp,
  Star,
  SunMedium,
  Type,
  Wand2,
  Waves,
} from 'lucide-react';
import type { PersonaId, ToolId } from '../types/studio';
import { useStudioStore } from '../store/useStudioStore';

interface ToolDef {
  id: ToolId;
  label: string;
  shortcut?: string;
  icon: React.ReactNode;
  subTools?: { id: ToolId; label: string }[];
}

const PERSONA_TOOLS: Record<PersonaId, ToolDef[]> = {
  'color-style': [
    { id: 'eyedropper', label: '吸管取色', shortcut: 'I', icon: <Pipette className="w-4 h-4" /> },
    { id: 'gamut-mask', label: '色域遮罩繪製', icon: <Hexagon className="w-4 h-4" /> },
    { id: 'recolor-brush', label: '智慧換色筆刷', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'paint-bucket', label: 'StyleDNA 填色桶', shortcut: 'G', icon: <PaintBucket className="w-4 h-4" /> },
    { id: 'gradient', label: '自由漸層', icon: <Blend className="w-4 h-4" />, subTools: [{ id: 'gradient', label: '線性/放射漸層' }, { id: 'mesh-gradient', label: '網格漸層' }] },
    { id: 'risograph', label: 'Risograph 疊印', icon: <Grid className="w-4 h-4" /> },
    { id: 'magic-wand', label: '魔術棒選取', shortcut: 'W', icon: <Wand2 className="w-4 h-4" /> },
    { id: 'brush', label: '試色筆刷', shortcut: 'B', icon: <Brush className="w-4 h-4" /> },
    { id: 'hand', label: '平移畫布', shortcut: 'Space', icon: <Hand className="w-4 h-4" /> },
    { id: 'zoom', label: '縮放視圖', shortcut: 'Z', icon: <Search className="w-4 h-4" /> },
  ],
  illustration: [
    { id: 'move', label: '移動工具', shortcut: 'V', icon: <MousePointer2 className="w-4 h-4" /> },
    {
      id: 'brush',
      label: '點陣筆刷',
      shortcut: 'B',
      icon: <Brush className="w-4 h-4" />,
      subTools: [
        { id: 'brush', label: 'G 筆尖 / 壓感筆刷' },
        { id: 'watercolor-brush', label: '擬真水彩濕畫筆刷' },
        { id: 'oil-brush', label: '厚塗油畫筆刷' },
        { id: 'dual-brush', label: '雙重質感筆刷' },
      ],
    },
    { id: 'pencil-vector', label: '向量線稿筆', icon: <Spline className="w-4 h-4" /> },
    {
      id: 'eraser',
      label: '橡皮擦',
      shortcut: 'E',
      icon: <Eraser className="w-4 h-4" />,
      subTools: [
        { id: 'eraser', label: '標準點陣橡皮擦' },
        { id: 'eraser-intersection', label: '擦除至交點（線稿）' },
      ],
    },
    { id: 'smudge', label: '塗抹混色', icon: <Droplet className="w-4 h-4" /> },
    { id: 'magic-wand', label: '魔術棒 (W)', shortcut: 'W', icon: <Wand2 className="w-4 h-4" /> },
    { id: 'paint-bucket', label: '封閉填色桶 (G)', shortcut: 'G', icon: <PaintBucket className="w-4 h-4" /> },
    { id: 'eyedropper', label: '吸色管 (I)', shortcut: 'I', icon: <Pipette className="w-4 h-4" /> },
    { id: 'screentone', label: '漫畫網點填充', icon: <Grid className="w-4 h-4" /> },
    { id: 'comic-frame', label: '漫畫分格框', icon: <Frame className="w-4 h-4" /> },
    { id: 'speech-bubble', label: '對白框工具', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'hand', label: '平移畫布', icon: <Hand className="w-4 h-4" /> },
    { id: 'rotate-canvas', label: '旋轉畫布', shortcut: 'R', icon: <RotateCw className="w-4 h-4" /> },
  ],
  vector: [
    { id: 'move', label: '選取物件 (V)', shortcut: 'V', icon: <MousePointer2 className="w-4 h-4" /> },
    { id: 'direct-select', label: '直接選取節點 (A)', shortcut: 'A', icon: <MousePointer className="w-4 h-4" /> },
    {
      id: 'pen',
      label: '貝茲鋼筆 (P)',
      shortcut: 'P',
      icon: <PenTool className="w-4 h-4" />,
      subTools: [
        { id: 'pen', label: '標準貝茲鋼筆' },
        { id: 'g2-curve', label: 'G2 平滑曲線模式' },
      ],
    },
    { id: 'pencil-vector', label: '向量鉛筆', icon: <Spline className="w-4 h-4" /> },
    {
      id: 'shape-rect',
      label: '幾何形狀',
      shortcut: 'M',
      icon: <Square className="w-4 h-4" />,
      subTools: [
        { id: 'shape-rect', label: '矩形 / 圓角矩形' },
        { id: 'shape-ellipse', label: '橢圓形' },
        { id: 'shape-polygon', label: '多邊形' },
        { id: 'shape-star', label: '星形' },
      ],
    },
    { id: 'shape-ellipse', label: '橢圓工具 (L)', shortcut: 'L', icon: <Circle className="w-4 h-4" /> },
    { id: 'shape-star', label: '星形工具', icon: <Star className="w-4 h-4" /> },
    { id: 'shape-builder', label: '形狀建立工具', icon: <Magnet className="w-4 h-4" /> },
    { id: 'image-trace', label: '點陣轉向量描圖', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'gradient', label: '網格 / 線性漸層', icon: <Blend className="w-4 h-4" /> },
    { id: 'eyedropper', label: '外觀吸管', shortcut: 'I', icon: <Pipette className="w-4 h-4" /> },
    { id: 'hand', label: '平移視圖', icon: <Hand className="w-4 h-4" /> },
  ],
  photo: [
    { id: 'move', label: '移動工具', shortcut: 'V', icon: <MousePointer2 className="w-4 h-4" /> },
    { id: 'marquee', label: '矩形選取框', icon: <Square className="w-4 h-4" /> },
    { id: 'lasso', label: '套索選取', icon: <Lasso className="w-4 h-4" /> },
    { id: 'magic-wand', label: '魔術棒選取 (W)', shortcut: 'W', icon: <Wand2 className="w-4 h-4" /> },
    { id: 'refine-edge', label: '髮絲級去背', icon: <Scissors className="w-4 h-4" /> },
    { id: 'spot-heal', label: '污點修復筆刷', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'clone-stamp', label: '仿製印章 (S)', shortcut: 'S', icon: <Stamp className="w-4 h-4" /> },
    { id: 'dodge-burn', label: '減淡 / 加深', icon: <SunMedium className="w-4 h-4" /> },
    { id: 'liquify', label: '液化視窗', icon: <Waves className="w-4 h-4" /> },
    { id: 'vanishing-point', label: '消失點透視面', icon: <Grid className="w-4 h-4" /> },
    { id: 'mesh-warp', label: '網格 / 人偶變形', icon: <Hexagon className="w-4 h-4" />, subTools: [{ id: 'mesh-warp', label: '網格變形' }, { id: 'puppet-warp', label: '人偶釘選變形' }] },
    { id: 'crop', label: '裁切畫布', shortcut: 'C', icon: <Crop className="w-4 h-4" /> },
  ],
  publishing: [
    { id: 'move', label: '物件選取', shortcut: 'V', icon: <MousePointer2 className="w-4 h-4" /> },
    { id: 'text', label: '橫排文字框 (T)', shortcut: 'T', icon: <Type className="w-4 h-4" /> },
    { id: 'text-vertical', label: '直排中文 + 注音', icon: <Type className="w-4 h-4 rotate-90" /> },
    { id: 'text-frame-link', label: '文字框串接', icon: <Link2 className="w-4 h-4" /> },
    { id: 'shape-rect', label: '圖片框架 / 留白', icon: <Frame className="w-4 h-4" /> },
    { id: 'pen', label: '文繞圖路徑', icon: <PenTool className="w-4 h-4" /> },
    { id: 'eyedropper', label: 'CMYK 吸色', icon: <Pipette className="w-4 h-4" /> },
    { id: 'hand', label: '檢視跨頁', icon: <Hand className="w-4 h-4" /> },
    { id: 'zoom', label: '縮放檢視', icon: <Search className="w-4 h-4" /> },
  ],
};

export const DynamicToolbar: React.FC = () => {
  const persona = useStudioStore((s) => s.persona);
  const activeTool = useStudioStore((s) => s.activeTool);
  const setActiveTool = useStudioStore((s) => s.setActiveTool);
  const hiddenTools = useStudioStore((s) => s.hiddenTools);
  const toggleHiddenTool = useStudioStore((s) => s.toggleHiddenTool);
  const foregroundColor = useStudioStore((s) => s.foregroundColor);
  const backgroundColorSwatch = useStudioStore((s) => s.backgroundColorSwatch);
  const swapColors = useStudioStore((s) => s.swapColors);
  const setActiveModal = useStudioStore((s) => s.setActiveModal);

  const [flyoutTool, setFlyoutTool] = useState<ToolId | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const tools = PERSONA_TOOLS[persona] || PERSONA_TOOLS.illustration;
  const visibleTools = tools.filter((t) => !hiddenTools.includes(t.id));

  const handleSelectTool = (toolId: ToolId) => {
    setActiveTool(toolId);
    setFlyoutTool(null);
    if (toolId === 'liquify' || toolId === 'vanishing-point' || toolId === 'mesh-warp' || toolId === 'puppet-warp') {
      setActiveModal('liquify');
    }
  };

  return (
    <aside
      aria-label="動態工具欄"
      className="w-12 bg-[#1F1F23] border-r border-zinc-800 flex flex-col items-center py-2 justify-between shrink-0 z-30 relative"
    >
      <div className="flex flex-col items-center gap-1 w-full px-1">
        {visibleTools.map((tool) => {
          const isActive =
            activeTool === tool.id ||
            (tool.subTools?.some((sub) => sub.id === activeTool) ?? false);
          return (
            <div key={tool.id} className="relative w-full flex justify-center">
              <button
                type="button"
                onClick={() => handleSelectTool(tool.id)}
                onContextMenu={(e) => {
                  if (tool.subTools) {
                    e.preventDefault();
                    setFlyoutTool(flyoutTool === tool.id ? null : tool.id);
                  }
                }}
                title={`${tool.label}${tool.shortcut ? ` (${tool.shortcut})` : ''}${tool.subTools ? ' · 右鍵展開子工具' : ''}`}
                aria-label={tool.label}
                aria-pressed={isActive}
                className={`w-9 h-9 rounded-md flex items-center justify-center transition-colors relative ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                }`}
              >
                {tool.icon}
                {tool.subTools && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setFlyoutTool(flyoutTool === tool.id ? null : tool.id);
                    }}
                    className="absolute right-0.5 bottom-0.5 w-1.5 h-1.5 border-r-2 border-b-2 border-current opacity-70"
                  />
                )}
              </button>

              {flyoutTool === tool.id && tool.subTools && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setFlyoutTool(null)} />
                  <div className="absolute left-full top-0 ml-2 w-44 bg-[#27272A] border border-zinc-700 rounded-lg shadow-xl py-1 z-50">
                    {tool.subTools.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSelectTool(sub.id)}
                        className={`w-full px-3 py-1.5 text-left text-xs hover:bg-zinc-700/70 ${
                          activeTool === sub.id ? 'text-blue-400 font-semibold' : 'text-zinc-200'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Swatch Pair & Tool Customizer */}
      <div className="flex flex-col items-center gap-2 pt-2 border-t border-zinc-800 w-full">
        <div className="relative w-8 h-8">
          <div
            className="w-5 h-5 rounded-sm border border-zinc-600 absolute bottom-0 right-0"
            style={{ backgroundColor: backgroundColorSwatch }}
            title={`背景色 ${backgroundColorSwatch}`}
          />
          <div
            className="w-5 h-5 rounded-sm border-2 border-zinc-100 absolute top-0 left-0 shadow"
            style={{ backgroundColor: foregroundColor }}
            title={`前景色 ${foregroundColor}`}
          />
        </div>
        <button
          type="button"
          onClick={swapColors}
          title="交換前景色與背景色 (X)"
          aria-label="交換前景色與背景色"
          className="p-1 text-zinc-400 hover:text-zinc-100 rounded hover:bg-zinc-800"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setCustomizeOpen((v) => !v)}
            title="自訂顯示/隱藏工具"
            aria-label="自訂工具欄"
            className="p-1 text-zinc-500 hover:text-zinc-200 rounded hover:bg-zinc-800"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
          {customizeOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setCustomizeOpen(false)} />
              <div className="absolute left-full bottom-0 ml-2 w-48 bg-[#27272A] border border-zinc-700 rounded-lg shadow-xl p-2 z-50">
                <div className="text-[11px] font-medium text-zinc-300 mb-1.5 px-1">
                  自訂目前工作區工具
                </div>
                <div className="max-h-52 overflow-y-auto studio-scroll space-y-1">
                  {tools.map((t) => {
                    const hidden = hiddenTools.includes(t.id);
                    return (
                      <label
                        key={t.id}
                        className="flex items-center justify-between px-1.5 py-1 rounded hover:bg-zinc-700/50 text-xs text-zinc-200 cursor-pointer"
                      >
                        <span>{t.label}</span>
                        <input
                          type="checkbox"
                          checked={!hidden}
                          onChange={() => toggleHiddenTool(t.id)}
                          className="accent-blue-500"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </aside>
  );
};
