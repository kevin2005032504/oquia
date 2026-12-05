import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  AIEngineConfig,
  BatchWorkshopItem,
  BlendMode,
  BrushSettings,
  CameraRawAdjustments,
  ColorMode,
  ColorProofMode,
  ColorWheelSpace,
  ColorwayVariant,
  DocumentUnit,
  FXStackItem,
  GamutMaskPoint,
  LayerNode,
  LayerType,
  MasterStyleDNA,
  MobileSheetTab,
  PersonaId,
  PigmentMixMode,
  RightPanelTab,
  RulerMode,
  SelectionState,
  StyleConflictQuestion,
  StyleReferenceImage,
  StudioDocument,
  ToolId,
  VectorLineartStroke,
  VectorShapeItem,
  ViewportLockMode,
  ViewportState,
} from '../types/studio';
import { DEFAULT_BRUSH_PRESETS, type BrushPreset } from '../core/brushEngine';
import {
  analyzeStyleReferences,
  clampColorToGamutMask,
  generateColorwayVariants,
  synthesizeMasterStyleDNA,
} from '../core/colorEngine';
import { DEFAULT_CAMERA_RAW } from '../core/fxPipeline';
import { toggleQuickViewportLock } from '../core/viewportLock';

function createInitialStarterDocument(): StudioDocument {
  const initialLayers: LayerNode[] = [
    {
      id: 'layer-bg-1',
      name: '背景畫布（可繪製點陣）',
      type: 'raster',
      visible: true,
      locked: false,
      opacity: 100,
      blendMode: 'normal',
      clippingMask: false,
      hasLayerMask: false,
      layerMaskEnabled: false,
      parentId: null,
      pageIndex: 0,
      frameIndex: 0,
      vectorShapes: [],
      lineartStrokes: [],
      fxStack: [],
    },
    {
      id: 'layer-vec-1',
      name: '核心幾何構圖（向量）',
      type: 'vector',
      visible: true,
      locked: false,
      opacity: 100,
      blendMode: 'normal',
      clippingMask: false,
      hasLayerMask: false,
      layerMaskEnabled: false,
      parentId: null,
      pageIndex: 0,
      frameIndex: 0,
      vectorShapes: [
        {
          id: 'shape-hero-1',
          kind: 'ellipse',
          x: 240,
          y: 165,
          width: 310,
          height: 310,
          rotation: 0,
          points: [],
          closed: true,
          fill: '#1D4ED8',
          fillGradient: {
            type: 'linear',
            angle: 135,
            stops: [
              { offset: 0, color: '#3B82F6' },
              { offset: 1, color: '#1E3A8A' },
            ],
          },
          stroke: '#93C5FD',
          strokeWidth: 2,
        },
        {
          id: 'shape-hero-2',
          kind: 'star',
          x: 470,
          y: 230,
          width: 240,
          height: 240,
          rotation: 0,
          points: [],
          closed: true,
          fill: '#F59E0B',
          stroke: '#FEF3C7',
          strokeWidth: 2,
        },
        {
          id: 'shape-hero-3',
          kind: 'rect',
          x: 160,
          y: 440,
          width: 640,
          height: 110,
          rotation: 0,
          points: [],
          closed: true,
          fill: '#27272A',
          stroke: '#52525B',
          strokeWidth: 2,
          cornerRadius: 16,
        },
      ],
      lineartStrokes: [],
      fxStack: [
        {
          id: 'fx-init-shadow',
          category: 'ps-layer-style',
          effectKey: 'drop-shadow',
          label: '陰影 (Drop Shadow)',
          enabled: true,
          opacity: 80,
          params: { offsetX: 8, offsetY: 12, blur: 20, color: '#000000' },
        },
      ],
    },
    {
      id: 'layer-lineart-1',
      name: '插畫向量線稿層',
      type: 'vector-lineart',
      visible: true,
      locked: false,
      opacity: 100,
      blendMode: 'normal',
      clippingMask: false,
      hasLayerMask: false,
      layerMaskEnabled: false,
      parentId: null,
      pageIndex: 0,
      frameIndex: 0,
      vectorShapes: [],
      lineartStrokes: [
        {
          id: 'stroke-demo-1',
          color: '#E4E4E7',
          opacity: 0.9,
          points: [
            { x: 185, y: 310, width: 3.5, pressure: 0.7 },
            { x: 310, y: 185, width: 4.8, pressure: 0.9 },
            { x: 520, y: 170, width: 5.2, pressure: 1 },
            { x: 740, y: 295, width: 3.2, pressure: 0.6 },
          ],
        },
      ],
      fxStack: [],
    },
    {
      id: 'layer-text-1',
      name: '標題文字層',
      type: 'text',
      visible: true,
      locked: false,
      opacity: 100,
      blendMode: 'normal',
      clippingMask: false,
      hasLayerMask: false,
      layerMaskEnabled: false,
      parentId: null,
      pageIndex: 0,
      frameIndex: 0,
      vectorShapes: [],
      lineartStrokes: [],
      textData: {
        content: '色彩與光影的設計宣言',
        fontFamily: 'Noto Sans TC, Plus Jakarta Sans, sans-serif',
        fontSize: 40,
        fontWeight: 700,
        lineHeight: 1.35,
        letterSpacing: 3,
        color: '#F4F4F5',
        align: 'left',
        vertical: false,
        rubyAnnotations: [
          { base: '色彩', ruby: 'ㄙㄜˋ ㄘㄞˇ' },
          { base: '光影', ruby: 'ㄍㄨㄤ ㄧㄥˇ' },
        ],
        x: 196,
        y: 468,
        width: 580,
        height: 80,
        textWrapPadding: 12,
        paragraphStyle: 'heading',
      },
      fxStack: [],
    },
    {
      id: 'layer-adj-1',
      name: 'Camera Raw 全局調色層',
      type: 'adjustment',
      visible: true,
      locked: false,
      opacity: 100,
      blendMode: 'normal',
      clippingMask: false,
      hasLayerMask: false,
      layerMaskEnabled: false,
      parentId: null,
      pageIndex: 0,
      frameIndex: 0,
      vectorShapes: [],
      lineartStrokes: [],
      adjustments: { ...DEFAULT_CAMERA_RAW },
      fxStack: [],
    },
  ];

  const initHistoryId = 'hist-root';
  return {
    id: 'doc-starter-1',
    name: 'Coloroox_創作專案_01',
    width: 960,
    height: 680,
    dpi: 300,
    unit: 'px',
    colorMode: 'RGB',
    bleedMm: 3,
    safeMarginMm: 10,
    backgroundColor: '#1E1E24',
    layers: initialLayers,
    activeLayerId: 'layer-bg-1',
    pages: [
      { id: 'page-1', name: '第 1 頁（封面）', masterApplied: true, notes: '主視覺跨頁' },
      { id: 'page-2', name: '第 2 頁（內頁左）', masterApplied: true, notes: '專題排版' },
      { id: 'page-3', name: '第 3 頁（內頁右）', masterApplied: true, notes: '直排與文繞圖' },
    ],
    activePageIndex: 0,
    facingSpreads: false,
    masterHeader: 'COLOROOX PRO 設計月刊',
    masterFooter: '全領域色彩與出版工作室',
    autoPageNumbers: true,
    framesCount: 4,
    activeFrameIndex: 0,
    fps: 8,
    onionSkinEnabled: true,
    historyNodes: [
      {
        id: initHistoryId,
        parentId: null,
        label: '建立初始畫布',
        timestamp: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
        layersSnapshot: JSON.parse(JSON.stringify(initialLayers)),
      },
    ],
    currentHistoryId: initHistoryId,
  };
}

export interface StudioStore {
  persona: PersonaId;
  activeTool: ToolId;
  hiddenTools: ToolId[];
  documents: StudioDocument[];
  activeDocId: string;
  viewport: ViewportState;
  rightPanelTab: RightPanelTab;
  rightPanelCollapsed: boolean;
  animationBarOpen: boolean;
  styleLabExpanded: boolean;
  mobileSheet: MobileSheetTab;

  // Color system
  foregroundColor: string;
  backgroundColorSwatch: string;
  colorWheelSpace: ColorWheelSpace;
  pigmentMixMode: PigmentMixMode;
  colorProofMode: ColorProofMode;
  gamutMaskEnabled: boolean;
  gamutMaskPolygon: GamutMaskPoint[];
  swatches: string[];
  colorwayVariants: ColorwayVariant[];

  // StyleLab (1-15 references + MasterStyleDNA)
  styleReferences: StyleReferenceImage[];
  styleCommonGenes: string[];
  styleConflicts: string[];
  styleQuestions: StyleConflictQuestion[];
  masterStyleDNA: MasterStyleDNA | null;
  styleLimitNotice: string | null;

  // Brush & Selection
  brush: BrushSettings;
  brushPresets: BrushPreset[];
  selection: SelectionState;
  timelapseFrames: string[];
  timelapseRecording: boolean;

  // Modals
  activeModal:
    | 'none'
    | 'new-doc'
    | 'resize-doc'
    | 'export'
    | 'filter-gallery'
    | 'liquify'
    | 'mannequin-3d'
    | 'batch-workshop'
    | 'ai-settings';

  // Batch Workshop & AI Engine
  aiConfig: AIEngineConfig;
  batchItems: BatchWorkshopItem[];

  // Toast notifications
  toastMessage: string | null;

  // Actions
  setPersona: (persona: PersonaId) => void;
  setActiveTool: (tool: ToolId) => void;
  toggleHiddenTool: (tool: ToolId) => void;
  setRightPanelTab: (tab: RightPanelTab) => void;
  toggleRightPanel: () => void;
  setAnimationBarOpen: (open: boolean) => void;
  setStyleLabExpanded: (open: boolean) => void;
  setMobileSheet: (tab: MobileSheetTab) => void;
  setActiveModal: (modal: StudioStore['activeModal']) => void;
  showToast: (msg: string) => void;

  // Document management
  getActiveDoc: () => StudioDocument;
  setActiveDocId: (id: string) => void;
  createDocument: (config: {
    name: string;
    width: number;
    height: number;
    dpi: number;
    unit: DocumentUnit;
    colorMode: ColorMode;
    bleedMm: number;
    backgroundColor: string;
    facingSpreads?: boolean;
  }) => void;
  closeDocument: (id: string) => void;
  resizeActiveDocument: (config: {
    width: number;
    height: number;
    dpi: number;
    resample: boolean;
  }) => void;
  importDocumentOrLayers: (payload: {
    document?: StudioDocument;
    layers?: LayerNode[];
    styleDNA?: MasterStyleDNA;
  }) => void;

  // Layer operations
  setActiveLayerId: (id: string) => void;
  addLayer: (type: LayerType, name?: string, rasterDataUrl?: string) => string;
  deleteLayer: (id: string) => void;
  duplicateLayer: (id: string) => void;
  reorderLayer: (id: string, direction: 'up' | 'down') => void;
  updateLayer: (id: string, patch: Partial<LayerNode>, recordHistoryLabel?: string) => void;
  updateLayerRaster: (id: string, dataUrl: string, historyLabel?: string) => void;
  addVectorShapeToActiveLayer: (shape: VectorShapeItem, historyLabel?: string) => void;
  replaceVectorShapesOnLayer: (layerId: string, shapes: VectorShapeItem[], historyLabel?: string) => void;
  addLineartStrokeToActiveLayer: (stroke: VectorLineartStroke) => void;
  replaceLineartStrokesOnLayer: (layerId: string, strokes: VectorLineartStroke[]) => void;
  updateActiveCameraRaw: (patch: Partial<CameraRawAdjustments>) => void;

  // FX Stack
  addFXToLayer: (layerId: string, item: FXStackItem) => void;
  updateFXOnLayer: (layerId: string, fxId: string, patch: Partial<FXStackItem>) => void;
  removeFXFromLayer: (layerId: string, fxId: string) => void;
  reorderFXOnLayer: (layerId: string, fxId: string, dir: 'up' | 'down') => void;

  // History Tree
  pushHistory: (label: string) => void;
  jumpToHistoryNode: (nodeId: string) => void;
  undo: () => void;
  redo: () => void;

  // Viewport & 3-stage lock
  setViewport: (patch: Partial<ViewportState>) => void;
  setViewportLock: (mode: ViewportLockMode) => void;
  toggleViewportLockQuick: () => void;
  resetViewportTransform: () => void;
  setRulerMode: (mode: RulerMode) => void;

  // Color actions
  setForegroundColor: (hex: string) => void;
  setBackgroundColorSwatch: (hex: string) => void;
  swapColors: () => void;
  setColorWheelSpace: (space: ColorWheelSpace) => void;
  setPigmentMixMode: (mode: PigmentMixMode) => void;
  setColorProofMode: (mode: ColorProofMode) => void;
  setGamutMaskEnabled: (enabled: boolean) => void;
  setGamutMaskPolygon: (poly: GamutMaskPoint[]) => void;
  applyColorwayToSwatches: (variant: ColorwayVariant) => void;

  // StyleLab actions
  addStyleReferences: (refs: StyleReferenceImage[]) => void;
  removeStyleReference: (id: string) => void;
  updateStyleReference: (id: string, patch: Partial<StyleReferenceImage>) => void;
  runStyleCrossAnalysis: () => void;
  updateStyleQuestion: (qId: string, selectedOptionId: string, customNote?: string) => void;
  synthesizeStyleDNA: (customName?: string) => void;
  loadStyleDNA: (dna: MasterStyleDNA) => void;

  // Brush & Selection & Timelapse
  updateBrush: (patch: Partial<BrushSettings>) => void;
  selectBrushPreset: (preset: BrushPreset) => void;
  addImportedBrushPreset: (preset: BrushPreset) => void;
  updateSelection: (patch: Partial<SelectionState>) => void;
  addTimelapseFrame: (dataUrl: string) => void;
  toggleTimelapseRecording: () => void;
  clearTimelapseFrames: () => void;

  // Publishing & Animation
  addPublishingPage: () => void;
  setActivePageIndex: (idx: number) => void;
  updatePublishingSettings: (patch: Partial<Pick<StudioDocument, 'facingSpreads' | 'masterHeader' | 'masterFooter' | 'autoPageNumbers' | 'bleedMm'>>) => void;
  addAnimationFrame: () => void;
  duplicateAnimationFrame: () => void;
  setActiveFrameIndex: (idx: number) => void;
  updateAnimationSettings: (patch: Partial<Pick<StudioDocument, 'fps' | 'onionSkinEnabled'>>) => void;

  // Batch Workshop & AI Settings
  setAIConfig: (patch: Partial<AIEngineConfig>) => void;
  addBatchItem: (category: BatchWorkshopItem['category'], prompt: string) => void;
  removeBatchItem: (id: string) => void;
  updateBatchItem: (id: string, patch: Partial<BatchWorkshopItem>) => void;
}

const initialDoc = createInitialStarterDocument();

export const useStudioStore = create<StudioStore>()(
  immer((set, get) => ({
    persona: 'illustration',
    activeTool: 'brush',
    hiddenTools: [],
    documents: [initialDoc],
    activeDocId: initialDoc.id,
    viewport: {
      zoom: 1,
      panX: 0,
      panY: 0,
      rotation: 0,
      viewportLock: 'unlocked',
      showRulers: true,
      showGrid: false,
      showBleed: false,
      smartGuides: true,
      rulerMode: 'none',
      tabletRingsEnabled: false,
      stylusOnly: false,
    },
    rightPanelTab: 'appearance',
    rightPanelCollapsed: false,
    animationBarOpen: false,
    styleLabExpanded: false,
    mobileSheet: 'none',

    foregroundColor: '#3B82F6',
    backgroundColorSwatch: '#F59E0B',
    colorWheelSpace: 'OKLCH',
    pigmentMixMode: 'kubelka-munk',
    colorProofMode: 'none',
    gamutMaskEnabled: false,
    gamutMaskPolygon: [
      { angle: 20, radius: 0.78 },
      { angle: 165, radius: 0.62 },
      { angle: 235, radius: 0.82 },
      { angle: 320, radius: 0.52 },
    ],
    swatches: ['#18181B', '#3B82F6', '#F59E0B', '#EC4899', '#10B981', '#F4F4F5', '#1E3A8A', '#7C2D12'],
    colorwayVariants: generateColorwayVariants(['#18181B', '#3B82F6', '#F59E0B', '#F4F4F5', '#EC4899']),

    styleReferences: [],
    styleCommonGenes: [],
    styleConflicts: [],
    styleQuestions: [],
    masterStyleDNA: null,
    styleLimitNotice: null,

    brush: {
      id: 'preset-gpen',
      name: 'G 筆尖（漫畫沾水筆）',
      size: 14,
      opacity: 100,
      flow: 100,
      hardness: 90,
      spacing: 12,
      stabilizer: 35,
      pressureSize: true,
      pressureOpacity: false,
      pressureCurve: [0.45, 0.55],
      wetMix: 0,
      dualBrushEnabled: false,
      dualBrushScale: 35,
      dualBrushScatter: 25,
      screentoneFreq: 10,
      screentoneAngle: 45,
      drawInsideBoundary: false,
      gapClosing: 2,
      eraseToIntersection: true,
      customTipName: null,
    },
    brushPresets: DEFAULT_BRUSH_PRESETS,
    selection: {
      active: false,
      tolerance: 24,
      contiguous: true,
      mode: 'replace',
      feather: 0,
      bounds: null,
      pixelCount: 0,
    },
    timelapseFrames: [],
    timelapseRecording: true,

    activeModal: 'none',

    aiConfig: {
      mode: 'offline-mock',
      model: 'gemini-4-hydrogen',
      customEndpoint: '',
      preserveStyleDNA: true,
    },
    batchItems: [
      { id: 'b-1', category: '背景', prompt: '黃昏海霧港灣與遠山剪影', status: 'idle', seed: 101 },
      { id: 'b-2', category: '人', prompt: '身著長風衣的旅人半身肖像', status: 'idle', seed: 202 },
      { id: 'b-3', category: '事', prompt: '狂風驟雨中的奔馳光軌', status: 'idle', seed: 303 },
      { id: 'b-4', category: '物', prompt: '手工釉面陶瓶與黃銅星盤', status: 'idle', seed: 404 },
    ],

    toastMessage: null,

    setPersona: (persona) =>
      set((state) => {
        state.persona = persona;
        state.styleLabExpanded = persona === 'color-style';
        if (persona === 'color-style') state.activeTool = 'eyedropper';
        else if (persona === 'illustration') state.activeTool = 'brush';
        else if (persona === 'vector') state.activeTool = 'pen';
        else if (persona === 'photo') state.activeTool = 'magic-wand';
        else if (persona === 'publishing') {
          state.activeTool = 'text';
          state.viewport.showBleed = true;
          state.rightPanelTab = 'typography';
        }
      }),

    setActiveTool: (tool) =>
      set((state) => {
        state.activeTool = tool;
      }),

    toggleHiddenTool: (tool) =>
      set((state) => {
        const idx = state.hiddenTools.indexOf(tool);
        if (idx >= 0) state.hiddenTools.splice(idx, 1);
        else state.hiddenTools.push(tool);
      }),

    setRightPanelTab: (tab) =>
      set((state) => {
        state.rightPanelTab = tab;
        state.rightPanelCollapsed = false;
      }),

    toggleRightPanel: () =>
      set((state) => {
        state.rightPanelCollapsed = !state.rightPanelCollapsed;
      }),

    setAnimationBarOpen: (open) =>
      set((state) => {
        state.animationBarOpen = open;
      }),

    setStyleLabExpanded: (open) =>
      set((state) => {
        state.styleLabExpanded = open;
      }),

    setMobileSheet: (tab) =>
      set((state) => {
        state.mobileSheet = state.mobileSheet === tab ? 'none' : tab;
      }),

    setActiveModal: (modal) =>
      set((state) => {
        state.activeModal = modal;
      }),

    showToast: (msg) => {
      set((state) => {
        state.toastMessage = msg;
      });
      setTimeout(() => {
        set((state) => {
          if (state.toastMessage === msg) state.toastMessage = null;
        });
      }, 3200);
    },

    getActiveDoc: () => {
      const s = get();
      return s.documents.find((d) => d.id === s.activeDocId) || s.documents[0];
    },

    setActiveDocId: (id) =>
      set((state) => {
        if (state.documents.some((d) => d.id === id)) {
          state.activeDocId = id;
        }
      }),

    createDocument: (cfg) =>
      set((state) => {
        const baseLayer: LayerNode = {
          id: `layer-base-${Date.now()}`,
          name: '背景點陣層',
          type: 'raster',
          visible: true,
          locked: false,
          opacity: 100,
          blendMode: 'normal',
          clippingMask: false,
          hasLayerMask: false,
          layerMaskEnabled: false,
          parentId: null,
          pageIndex: 0,
          frameIndex: 0,
          vectorShapes: [],
          lineartStrokes: [],
          fxStack: [],
        };
        const rootHistId = `hist-${Date.now()}`;
        const newDoc: StudioDocument = {
          id: `doc-${Date.now()}`,
          name: cfg.name || '未命名畫布',
          width: cfg.width,
          height: cfg.height,
          dpi: cfg.dpi,
          unit: cfg.unit,
          colorMode: cfg.colorMode,
          bleedMm: cfg.bleedMm,
          safeMarginMm: 10,
          backgroundColor: cfg.backgroundColor,
          layers: [baseLayer],
          activeLayerId: baseLayer.id,
          pages: [{ id: 'p-1', name: '第 1 頁', masterApplied: true, notes: '' }],
          activePageIndex: 0,
          facingSpreads: !!cfg.facingSpreads,
          masterHeader: cfg.name || 'Coloroox 出版專案',
          masterFooter: 'Coloroox Pro',
          autoPageNumbers: true,
          framesCount: 1,
          activeFrameIndex: 0,
          fps: 12,
          onionSkinEnabled: false,
          historyNodes: [
            {
              id: rootHistId,
              parentId: null,
              label: `新建文件 (${cfg.width}×${cfg.height} · ${cfg.dpi} DPI)`,
              timestamp: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
              layersSnapshot: JSON.parse(JSON.stringify([baseLayer])),
            },
          ],
          currentHistoryId: rootHistId,
        };
        state.documents.push(newDoc);
        state.activeDocId = newDoc.id;
        state.activeModal = 'none';
        state.viewport.zoom = 0.85;
        state.viewport.panX = 0;
        state.viewport.panY = 0;
        state.viewport.rotation = 0;
        if (cfg.bleedMm > 0) state.viewport.showBleed = true;
        state.toastMessage = `已建立「${newDoc.name}」（${cfg.width}×${cfg.height}px · ${cfg.dpi} DPI）`;
      }),

    closeDocument: (id) =>
      set((state) => {
        if (state.documents.length <= 1) return;
        const idx = state.documents.findIndex((d) => d.id === id);
        if (idx >= 0) {
          state.documents.splice(idx, 1);
          if (state.activeDocId === id) {
            state.activeDocId = state.documents[Math.max(0, idx - 1)].id;
          }
        }
      }),

    resizeActiveDocument: ({ width, height, dpi, resample }) =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        const sx = width / Math.max(1, doc.width);
        const sy = height / Math.max(1, doc.height);
        doc.width = Math.max(64, Math.round(width));
        doc.height = Math.max(64, Math.round(height));
        doc.dpi = Math.max(36, Math.round(dpi));
        if (resample) {
          doc.layers.forEach((layer) => {
            layer.vectorShapes.forEach((s) => {
              s.x *= sx;
              s.y *= sy;
              s.width *= sx;
              s.height *= sy;
              s.points.forEach((p) => {
                p.x *= sx;
                p.y *= sy;
              });
            });
          });
        }
        state.activeModal = 'none';
        state.toastMessage = `已更新尺寸至 ${doc.width}×${doc.height}px（${doc.dpi} DPI · ${resample ? '重新取樣' : '畫布裁切'}）`;
      }),

    importDocumentOrLayers: (payload) =>
      set((state) => {
        if (payload.styleDNA) {
          state.masterStyleDNA = payload.styleDNA;
          state.swatches = payload.styleDNA.fullPalette;
          state.gamutMaskPolygon = payload.styleDNA.gamutPolygon;
          state.colorwayVariants = generateColorwayVariants(payload.styleDNA.fullPalette);
          state.toastMessage = `已載入風格配方「${payload.styleDNA.name}」`;
        }
        if (payload.document) {
          state.documents.push(payload.document);
          state.activeDocId = payload.document.id;
          state.toastMessage = `已開啟專案「${payload.document.name}」`;
        } else if (payload.layers && payload.layers.length > 0) {
          const doc = state.documents.find((d) => d.id === state.activeDocId);
          if (doc) {
            payload.layers.forEach((l) => {
              l.pageIndex = doc.activePageIndex;
              l.frameIndex = doc.activeFrameIndex;
              doc.layers.push(l);
            });
            doc.activeLayerId = payload.layers[payload.layers.length - 1].id;
            state.toastMessage = `已置入 ${payload.layers.length} 個圖層`;
          }
        }
      }),

    setActiveLayerId: (id) =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (doc && doc.layers.some((l) => l.id === id)) {
          doc.activeLayerId = id;
        }
      }),

    addLayer: (type, name, rasterDataUrl) => {
      const id = `layer-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        const typeLabelMap: Record<LayerType, string> = {
          raster: '點陣圖層',
          vector: '向量圖層',
          'vector-lineart': '向量線稿層',
          text: '文字圖層',
          group: '圖層群組',
          adjustment: '調整圖層',
          'comic-panel': '漫畫分格框',
        };
        const newLayer: LayerNode = {
          id,
          name: name || `${typeLabelMap[type]} ${doc.layers.length + 1}`,
          type,
          visible: true,
          locked: false,
          opacity: 100,
          blendMode: 'normal',
          clippingMask: false,
          hasLayerMask: false,
          layerMaskEnabled: false,
          parentId: null,
          pageIndex: doc.activePageIndex,
          frameIndex: doc.activeFrameIndex,
          rasterDataUrl,
          vectorShapes:
            type === 'comic-panel'
              ? [
                  {
                    id: `comic-${Date.now()}`,
                    kind: 'comic-frame',
                    x: 80,
                    y: 80,
                    width: Math.max(200, doc.width - 160),
                    height: Math.max(180, doc.height * 0.4),
                    rotation: 0,
                    points: [],
                    closed: true,
                    fill: 'none',
                    stroke: '#F4F4F5',
                    strokeWidth: 4,
                  },
                ]
              : [],
          lineartStrokes: [],
          textData:
            type === 'text'
              ? {
                  content: '雙擊編輯文字內容（支援直排與注音標記）',
                  fontFamily: 'Noto Sans TC, sans-serif',
                  fontSize: 28,
                  fontWeight: 600,
                  lineHeight: 1.5,
                  letterSpacing: 1,
                  color: state.foregroundColor,
                  align: 'left',
                  vertical: state.activeTool === 'text-vertical',
                  rubyAnnotations: [{ base: '注音', ruby: 'ㄓㄨˋ ㄧㄣ' }],
                  x: 120,
                  y: 120,
                  width: 380,
                  height: 160,
                  textWrapPadding: 12,
                  paragraphStyle: 'body',
                }
              : undefined,
          adjustments: type === 'adjustment' ? { ...DEFAULT_CAMERA_RAW } : undefined,
          fxStack: [],
        };
        doc.layers.push(newLayer);
        doc.activeLayerId = id;
      });
      get().pushHistory(`新增${name || type}`);
      return id;
    },

    deleteLayer: (id) => {
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc || doc.layers.length <= 1) return;
        const idx = doc.layers.findIndex((l) => l.id === id);
        if (idx >= 0) {
          doc.layers.splice(idx, 1);
          if (doc.activeLayerId === id) {
            doc.activeLayerId = doc.layers[Math.max(0, idx - 1)].id;
          }
        }
      });
      get().pushHistory('刪除圖層');
    },

    duplicateLayer: (id) => {
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        const src = doc.layers.find((l) => l.id === id);
        if (!src) return;
        const clone: LayerNode = JSON.parse(JSON.stringify(src));
        clone.id = `layer-dup-${Date.now()}`;
        clone.name = `${src.name} 拷貝`;
        doc.layers.push(clone);
        doc.activeLayerId = clone.id;
      });
      get().pushHistory('複製圖層');
    },

    reorderLayer: (id, direction) =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        const idx = doc.layers.findIndex((l) => l.id === id);
        if (idx < 0) return;
        const target = direction === 'up' ? idx + 1 : idx - 1;
        if (target < 0 || target >= doc.layers.length) return;
        const [item] = doc.layers.splice(idx, 1);
        doc.layers.splice(target, 0, item);
      }),

    updateLayer: (id, patch, historyLabel) => {
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        const layer = doc.layers.find((l) => l.id === id);
        if (layer) Object.assign(layer, patch);
      });
      if (historyLabel) get().pushHistory(historyLabel);
    },

    updateLayerRaster: (id, dataUrl, historyLabel) => {
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        const layer = doc.layers.find((l) => l.id === id);
        if (layer) layer.rasterDataUrl = dataUrl;
      });
      if (historyLabel) get().pushHistory(historyLabel);
    },

    addVectorShapeToActiveLayer: (shape, historyLabel) => {
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        let layer = doc.layers.find((l) => l.id === doc.activeLayerId);
        if (!layer || (layer.type !== 'vector' && layer.type !== 'comic-panel')) {
          layer = doc.layers.find((l) => l.type === 'vector');
        }
        if (!layer) {
          const newId = `layer-vec-${Date.now()}`;
          layer = {
            id: newId,
            name: '向量圖層',
            type: 'vector',
            visible: true,
            locked: false,
            opacity: 100,
            blendMode: 'normal',
            clippingMask: false,
            hasLayerMask: false,
            layerMaskEnabled: false,
            parentId: null,
            pageIndex: doc.activePageIndex,
            frameIndex: doc.activeFrameIndex,
            vectorShapes: [],
            lineartStrokes: [],
            fxStack: [],
          };
          doc.layers.push(layer);
          doc.activeLayerId = newId;
        }
        layer.vectorShapes.push(shape);
      });
      get().pushHistory(historyLabel || '新增向量圖形');
    },

    replaceVectorShapesOnLayer: (layerId, shapes, historyLabel) => {
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        const layer = doc.layers.find((l) => l.id === layerId);
        if (layer) layer.vectorShapes = shapes;
      });
      if (historyLabel) get().pushHistory(historyLabel);
    },

    addLineartStrokeToActiveLayer: (stroke) => {
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        const layer = doc.layers.find((l) => l.id === doc.activeLayerId);
        if (layer) layer.lineartStrokes.push(stroke);
      });
      get().pushHistory('向量線稿筆畫');
    },

    replaceLineartStrokesOnLayer: (layerId, strokes) => {
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        const layer = doc.layers.find((l) => l.id === layerId);
        if (layer) layer.lineartStrokes = strokes;
      });
      get().pushHistory('調整向量線稿');
    },

    updateActiveCameraRaw: (patch) =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        let adjLayer = doc.layers.find((l) => l.id === doc.activeLayerId && l.type === 'adjustment');
        if (!adjLayer) adjLayer = doc.layers.find((l) => l.type === 'adjustment');
        if (!adjLayer) {
          adjLayer = {
            id: `layer-adj-${Date.now()}`,
            name: 'Camera Raw 調色層',
            type: 'adjustment',
            visible: true,
            locked: false,
            opacity: 100,
            blendMode: 'normal',
            clippingMask: false,
            hasLayerMask: false,
            layerMaskEnabled: false,
            parentId: null,
            pageIndex: doc.activePageIndex,
            frameIndex: doc.activeFrameIndex,
            vectorShapes: [],
            lineartStrokes: [],
            adjustments: { ...DEFAULT_CAMERA_RAW },
            fxStack: [],
          };
          doc.layers.push(adjLayer);
        }
        if (!adjLayer.adjustments) adjLayer.adjustments = { ...DEFAULT_CAMERA_RAW };
        Object.assign(adjLayer.adjustments, patch);
      }),

    addFXToLayer: (layerId, item) => {
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        const layer = doc?.layers.find((l) => l.id === layerId);
        if (layer) layer.fxStack.push(item);
      });
      get().pushHistory(`套用特效：${item.label}`);
    },

    updateFXOnLayer: (layerId, fxId, patch) =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        const layer = doc?.layers.find((l) => l.id === layerId);
        const fx = layer?.fxStack.find((f) => f.id === fxId);
        if (fx) Object.assign(fx, patch);
      }),

    removeFXFromLayer: (layerId, fxId) => {
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        const layer = doc?.layers.find((l) => l.id === layerId);
        if (layer) layer.fxStack = layer.fxStack.filter((f) => f.id !== fxId);
      });
      get().pushHistory('移除外觀特效');
    },

    reorderFXOnLayer: (layerId, fxId, dir) =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        const layer = doc?.layers.find((l) => l.id === layerId);
        if (!layer) return;
        const idx = layer.fxStack.findIndex((f) => f.id === fxId);
        const next = dir === 'up' ? idx - 1 : idx + 1;
        if (idx < 0 || next < 0 || next >= layer.fxStack.length) return;
        const [item] = layer.fxStack.splice(idx, 1);
        layer.fxStack.splice(next, 0, item);
      }),

    pushHistory: (label) =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        const newId = `hist-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        doc.historyNodes.push({
          id: newId,
          parentId: doc.currentHistoryId,
          label,
          timestamp: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
          layersSnapshot: JSON.parse(JSON.stringify(doc.layers)),
        });
        if (doc.historyNodes.length > 40) {
          doc.historyNodes.shift();
        }
        doc.currentHistoryId = newId;
      }),

    jumpToHistoryNode: (nodeId) =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        const node = doc.historyNodes.find((n) => n.id === nodeId);
        if (!node) return;
        doc.layers = JSON.parse(JSON.stringify(node.layersSnapshot));
        doc.currentHistoryId = node.id;
        if (!doc.layers.some((l) => l.id === doc.activeLayerId) && doc.layers[0]) {
          doc.activeLayerId = doc.layers[0].id;
        }
      }),

    undo: () => {
      const doc = get().getActiveDoc();
      const curr = doc.historyNodes.find((n) => n.id === doc.currentHistoryId);
      if (curr?.parentId) {
        get().jumpToHistoryNode(curr.parentId);
        get().showToast(`已復原：${curr.label}`);
      }
    },

    redo: () => {
      const doc = get().getActiveDoc();
      const child = doc.historyNodes.find((n) => n.parentId === doc.currentHistoryId);
      if (child) {
        get().jumpToHistoryNode(child.id);
        get().showToast(`已重做：${child.label}`);
      }
    },

    setViewport: (patch) =>
      set((state) => {
        Object.assign(state.viewport, patch);
      }),

    setViewportLock: (mode) =>
      set((state) => {
        state.viewport.viewportLock = mode;
        state.toastMessage =
          mode === 'lock-all'
            ? '畫布已全鎖定（縮放/平移/旋轉已凍結，可安心繪圖）'
            : mode === 'lock-rotation'
              ? '已鎖定畫布旋轉角度（保留縮放與平移）'
              : '畫布視口已解鎖';
      }),

    toggleViewportLockQuick: () => {
      const next = toggleQuickViewportLock(get().viewport.viewportLock);
      get().setViewportLock(next);
    },

    resetViewportTransform: () =>
      set((state) => {
        state.viewport.zoom = 1;
        state.viewport.panX = 0;
        state.viewport.panY = 0;
        state.viewport.rotation = 0;
        state.toastMessage = '畫布已置中並歸零角度';
      }),

    setRulerMode: (mode) =>
      set((state) => {
        state.viewport.rulerMode = mode;
      }),

    setForegroundColor: (hex) =>
      set((state) => {
        const finalHex = state.gamutMaskEnabled
          ? clampColorToGamutMask(hex, state.gamutMaskPolygon)
          : hex;
        state.foregroundColor = finalHex.toUpperCase();
      }),

    setBackgroundColorSwatch: (hex) =>
      set((state) => {
        state.backgroundColorSwatch = hex.toUpperCase();
      }),

    swapColors: () =>
      set((state) => {
        const tmp = state.foregroundColor;
        state.foregroundColor = state.backgroundColorSwatch;
        state.backgroundColorSwatch = tmp;
      }),

    setColorWheelSpace: (space) =>
      set((state) => {
        state.colorWheelSpace = space;
      }),

    setPigmentMixMode: (mode) =>
      set((state) => {
        state.pigmentMixMode = mode;
      }),

    setColorProofMode: (mode) =>
      set((state) => {
        state.colorProofMode = mode;
      }),

    setGamutMaskEnabled: (enabled) =>
      set((state) => {
        state.gamutMaskEnabled = enabled;
        if (enabled) {
          state.foregroundColor = clampColorToGamutMask(
            state.foregroundColor,
            state.gamutMaskPolygon
          );
        }
      }),

    setGamutMaskPolygon: (poly) =>
      set((state) => {
        state.gamutMaskPolygon = poly;
      }),

    applyColorwayToSwatches: (variant) =>
      set((state) => {
        state.swatches = [variant.dominant60, variant.secondary30, variant.accent10, ...variant.palette];
        state.foregroundColor = variant.accent10;
        state.toastMessage = `已套用配色方案「${variant.name}」至色票庫`;
      }),

    addStyleReferences: (refs) =>
      set((state) => {
        const remaining = 15 - state.styleReferences.length;
        if (remaining <= 0) {
          state.styleLimitNotice = '參考圖已達上限（最多 15 張），請先移除舊參考圖後再導入。';
          return;
        }
        if (refs.length > remaining) {
          state.styleLimitNotice = `超過 15 張上限！僅保留前 ${remaining} 張新導入圖片（總數上限 15 張）。`;
        } else {
          state.styleLimitNotice = null;
        }
        state.styleReferences.push(...refs.slice(0, remaining));
      }),

    removeStyleReference: (id) =>
      set((state) => {
        state.styleReferences = state.styleReferences.filter((r) => r.id !== id);
        state.styleLimitNotice = null;
      }),

    updateStyleReference: (id, patch) =>
      set((state) => {
        const ref = state.styleReferences.find((r) => r.id === id);
        if (ref) Object.assign(ref, patch);
      }),

    runStyleCrossAnalysis: () =>
      set((state) => {
        const res = analyzeStyleReferences(state.styleReferences);
        state.styleCommonGenes = res.commonGenes;
        state.styleConflicts = res.conflicts;
        state.styleQuestions = res.questions;
      }),

    updateStyleQuestion: (qId, selectedOptionId, customNote) =>
      set((state) => {
        const q = state.styleQuestions.find((item) => item.id === qId);
        if (q) {
          q.selectedOptionId = selectedOptionId;
          if (customNote !== undefined) q.customNote = customNote;
        }
      }),

    synthesizeStyleDNA: (customName) =>
      set((state) => {
        const dna = synthesizeMasterStyleDNA(
          customName || 'Coloroox 大師風格 DNA',
          state.styleReferences,
          state.styleQuestions
        );
        state.masterStyleDNA = dna;
        state.swatches = dna.fullPalette;
        state.gamutMaskPolygon = dna.gamutPolygon;
        state.colorwayVariants = generateColorwayVariants(dna.fullPalette);
        state.foregroundColor = dna.primaryColors[1] || dna.primaryColors[0];
        state.toastMessage = `已合成「${dna.name}」並同步色票、色域遮罩與濾鏡參數`;
      }),

    loadStyleDNA: (dna) =>
      set((state) => {
        state.masterStyleDNA = dna;
        state.swatches = dna.fullPalette;
        state.gamutMaskPolygon = dna.gamutPolygon;
        state.colorwayVariants = generateColorwayVariants(dna.fullPalette);
        state.toastMessage = `已套用 MasterStyleDNA：「${dna.name}」`;
      }),

    updateBrush: (patch) =>
      set((state) => {
        Object.assign(state.brush, patch);
      }),

    selectBrushPreset: (preset) =>
      set((state) => {
        state.brush = { ...state.brush, ...preset.settings, id: preset.id, name: preset.name };
        state.activeTool = preset.tool;
      }),

    addImportedBrushPreset: (preset) =>
      set((state) => {
        state.brushPresets.unshift(preset);
        state.brush = { ...state.brush, ...preset.settings, id: preset.id, name: preset.name };
        state.toastMessage = `已匯入外部筆刷：${preset.name}`;
      }),

    updateSelection: (patch) =>
      set((state) => {
        Object.assign(state.selection, patch);
      }),

    addTimelapseFrame: (dataUrl) =>
      set((state) => {
        if (!state.timelapseRecording) return;
        state.timelapseFrames.push(dataUrl);
        if (state.timelapseFrames.length > 60) state.timelapseFrames.shift();
      }),

    toggleTimelapseRecording: () =>
      set((state) => {
        state.timelapseRecording = !state.timelapseRecording;
      }),

    clearTimelapseFrames: () =>
      set((state) => {
        state.timelapseFrames = [];
      }),

    addPublishingPage: () =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        const num = doc.pages.length + 1;
        doc.pages.push({
          id: `page-${Date.now()}`,
          name: `第 ${num} 頁`,
          masterApplied: true,
          notes: '',
        });
        doc.activePageIndex = doc.pages.length - 1;
      }),

    setActivePageIndex: (idx) =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (doc && idx >= 0 && idx < doc.pages.length) {
          doc.activePageIndex = idx;
        }
      }),

    updatePublishingSettings: (patch) =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (doc) Object.assign(doc, patch);
      }),

    addAnimationFrame: () =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        doc.framesCount += 1;
        doc.activeFrameIndex = doc.framesCount - 1;
      }),

    duplicateAnimationFrame: () =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (!doc) return;
        const srcIdx = doc.activeFrameIndex;
        const newIdx = doc.framesCount;
        doc.framesCount += 1;
        const toClone = doc.layers.filter((l) => l.frameIndex === srcIdx);
        toClone.forEach((l) => {
          const c: LayerNode = JSON.parse(JSON.stringify(l));
          c.id = `layer-f${newIdx}-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`;
          c.frameIndex = newIdx;
          doc.layers.push(c);
        });
        doc.activeFrameIndex = newIdx;
      }),

    setActiveFrameIndex: (idx) =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (doc && idx >= 0 && idx < doc.framesCount) {
          doc.activeFrameIndex = idx;
        }
      }),

    updateAnimationSettings: (patch) =>
      set((state) => {
        const doc = state.documents.find((d) => d.id === state.activeDocId);
        if (doc) Object.assign(doc, patch);
      }),

    setAIConfig: (patch) =>
      set((state) => {
        Object.assign(state.aiConfig, patch);
      }),

    addBatchItem: (category, prompt) =>
      set((state) => {
        state.batchItems.push({
          id: `b-${Date.now()}`,
          category,
          prompt,
          status: 'idle',
          seed: Math.floor(Math.random() * 9999),
        });
      }),

    removeBatchItem: (id) =>
      set((state) => {
        state.batchItems = state.batchItems.filter((item) => item.id !== id);
      }),

    updateBatchItem: (id, patch) =>
      set((state) => {
        const item = state.batchItems.find((i) => i.id === id);
        if (item) Object.assign(item, patch);
      }),
  }))
);
