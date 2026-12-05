# Coloroox Pro — 架構規則鎖定（AGENTS.md v3.1）

本文件鎖定 **Coloroox Pro** 全領域專業級設計與色彩創作軟體的技術架構、渲染管線、檔案格式與互動規範。所有開發階段（Phase 0–12）均須嚴格遵守。

## 1. 核心技術堆疊
- **前端框架**：React 19 / React 18 相容 + Vite + TypeScript (Strict) + Tailwind CSS v4
- **狀態管理**：Zustand + Immer（統一管理多文件、圖層樹、視口狀態、三段式鎖定、歷史紀錄樹、MasterStyleDNA 與外觀特效堆疊）
- **圖示與字體**：`lucide-react`、`Plus Jakarta Sans`、`Noto Sans TC`、`JetBrains Mono`（數據強制 `tabular-nums`）

## 2. 效能與混合畫布引擎
- **120Hz 高幀率視口控制**：
  - `requestAnimationFrame` + GPU `transform`（縮放 / 旋轉 / 平移）
  - 內建三段式畫布鎖定：`viewportLock: 'unlocked' | 'lock-rotation' | 'lock-all'`（快捷鍵 `Shift + L`）
  - 行動端強制隔離瀏覽器手勢：`touch-action: none`、`overscroll-behavior: none`、`-webkit-user-select: none`
- **點陣與特效核心**：
  - WebGL2 Ping-Pong Framebuffer 管線（優先 `RGBA16F` 半浮點紋理，不支援時自動降級 `RGBA8`）＋ Offscreen HTML5 Canvas 2D 混合合成
  - 統一 `UnifiedFXPipeline` + Shader Registry + SDF 著色器，支援 PS 10 種圖層樣式、濾鏡收藏館 47 種濾鏡與標準濾鏡群組 32 種
- **向量核心**：
  - `paper`（Paper.js）負責貝茲路徑、節點控制柄、Shape Builder、Pathfinder 布林運算、Image Trace 描圖與 AI 15 種非破壞性彎曲（Warp）與雙軌向量特效
- **3D 輔助與 3D 向量材質核心**：
  - `three`（Three.js 離屏 PBR 渲染層，含 `RoomEnvironment`、Extrude/Revolve/Inflate/Rotate 與可動關節 3D 人偶轉線稿引擎，支援軟體 WebGL 按需渲染防護）

## 3. 全格式檔案讀寫與印前引擎
- **PSD**：`ag-psd`（多圖層、透明度、遮色片與 25 種混合模式讀寫）
- **AI / PDF / PDF-X**：`pdfjs-dist`（解析向量與頁面尺寸）＋ `pdf-lib`（向量與含出血/裁切標記印前輸出）
- **專案與批次封裝**：`jszip`（`.clx` 專案檔、`.style` 配方檔與批次工坊 ZIP）
- **真實 DPI 點陣輸出**：二進位寫入 PNG `pHYs` chunk 與 JPEG JFIF `APP0` 標頭，確保 300 DPI 實體公分數精準

## 4. AI 雙軌與離線原則（零空殼鐵律）
- 所有特效必真實改變像素或向量幾何，嚴禁 TODO 與空函式。
- 所有 AI 創作功能（15 圖風格混音、跨圖衝突提問、智慧去背、局部重繪、線稿上色、批次工坊）均內建 100% 可離線運作的高擬真演算法引擎，並可切換雲端 AI 模式。

## 5. PWA、響應式與雲端靜態發佈
- `vite-plugin-pwa` 完整離線快取、`manifest.webmanifest`（192/512/maskable PNG + Apple Touch Icon）與應用程式內安裝提示。
- 全介面繁體中文（Traditional Chinese），深色專業工作室風格（`#18181B` / `#27272A`）。
- 桌面快捷鍵、平板雙圓環、手機端（`max-width: 768px`）`100dvh` 安全區域、底部抽屜與防手掌誤觸（Stylus-Only）。
- 靜態託管設定：`vercel.json`、`public/_redirects`、`edgeone.json`，零修改即可部署至 Cloudflare Pages / Vercel / EdgeOne Pages。
