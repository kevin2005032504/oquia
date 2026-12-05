export type PersonaId =
  | 'color-style'
  | 'illustration'
  | 'vector'
  | 'photo'
  | 'publishing';

export type ViewportLockMode = 'unlocked' | 'lock-rotation' | 'lock-all';

export type DocumentUnit = 'px' | 'mm' | 'cm' | 'in';

export type ColorMode = 'RGB' | 'CMYK';

export type ColorWheelSpace = 'OKLCH' | 'HSB' | 'RGB' | 'CMYK';

export type PigmentMixMode = 'rgb' | 'kubelka-munk';

export type ColorProofMode =
  | 'none'
  | 'grayscale'
  | 'protanopia'
  | 'deuteranopia'
  | 'tritanopia'
  | 'cmyk-gamut';

export type BlendMode =
  | 'normal'
  | 'dissolve'
  | 'darken'
  | 'multiply'
  | 'color-burn'
  | 'linear-burn'
  | 'darker-color'
  | 'lighten'
  | 'screen'
  | 'color-dodge'
  | 'linear-dodge'
  | 'lighter-color'
  | 'overlay'
  | 'soft-light'
  | 'hard-light'
  | 'vivid-light'
  | 'linear-light'
  | 'pin-light'
  | 'hard-mix'
  | 'difference'
  | 'exclusion'
  | 'subtract'
  | 'divide'
  | 'hue'
  | 'saturation'
  | 'color'
  | 'luminosity';

export const BLEND_MODES: { value: BlendMode; label: string; canvasOp: GlobalCompositeOperation }[] = [
  { value: 'normal', label: '正常 (Normal)', canvasOp: 'source-over' },
  { value: 'dissolve', label: '溶解 (Dissolve)', canvasOp: 'source-over' },
  { value: 'darken', label: '變暗 (Darken)', canvasOp: 'darken' },
  { value: 'multiply', label: '色彩增值 (Multiply)', canvasOp: 'multiply' },
  { value: 'color-burn', label: '加深顏色 (Color Burn)', canvasOp: 'color-burn' },
  { value: 'linear-burn', label: '線性加深 (Linear Burn)', canvasOp: 'multiply' },
  { value: 'darker-color', label: '較深顏色 (Darker Color)', canvasOp: 'darken' },
  { value: 'lighten', label: '變亮 (Lighten)', canvasOp: 'lighten' },
  { value: 'screen', label: '濾色 (Screen)', canvasOp: 'screen' },
  { value: 'color-dodge', label: '加亮顏色 (Color Dodge)', canvasOp: 'color-dodge' },
  { value: 'linear-dodge', label: '線性加亮 (Linear Dodge)', canvasOp: 'lighter' },
  { value: 'lighter-color', label: '較淺顏色 (Lighter Color)', canvasOp: 'lighten' },
  { value: 'overlay', label: '覆蓋 (Overlay)', canvasOp: 'overlay' },
  { value: 'soft-light', label: '柔光 (Soft Light)', canvasOp: 'soft-light' },
  { value: 'hard-light', label: '實光 (Hard Light)', canvasOp: 'hard-light' },
  { value: 'vivid-light', label: '強烈光源 (Vivid Light)', canvasOp: 'hard-light' },
  { value: 'linear-light', label: '線性光源 (Linear Light)', canvasOp: 'hard-light' },
  { value: 'pin-light', label: '點光源 (Pin Light)', canvasOp: 'overlay' },
  { value: 'hard-mix', label: '實色疊印混合 (Hard Mix)', canvasOp: 'hard-light' },
  { value: 'difference', label: '差異化 (Difference)', canvasOp: 'difference' },
  { value: 'exclusion', label: '排除 (Exclusion)', canvasOp: 'exclusion' },
  { value: 'subtract', label: '減去 (Subtract)', canvasOp: 'difference' },
  { value: 'divide', label: '分割 (Divide)', canvasOp: 'color-dodge' },
  { value: 'hue', label: '色相 (Hue)', canvasOp: 'hue' },
  { value: 'saturation', label: '飽和度 (Saturation)', canvasOp: 'saturation' },
  { value: 'color', label: '顏色 (Color)', canvasOp: 'color' },
  { value: 'luminosity', label: '明度 (Luminosity)', canvasOp: 'luminosity' },
];

export type ToolId =
  | 'move'
  | 'direct-select'
  | 'marquee'
  | 'lasso'
  | 'magic-wand'
  | 'eyedropper'
  | 'brush'
  | 'watercolor-brush'
  | 'oil-brush'
  | 'dual-brush'
  | 'pencil-vector'
  | 'eraser'
  | 'eraser-intersection'
  | 'smudge'
  | 'clone-stamp'
  | 'spot-heal'
  | 'dodge-burn'
  | 'paint-bucket'
  | 'gradient'
  | 'mesh-gradient'
  | 'pen'
  | 'g2-curve'
  | 'shape-rect'
  | 'shape-ellipse'
  | 'shape-polygon'
  | 'shape-star'
  | 'shape-builder'
  | 'image-trace'
  | 'comic-frame'
  | 'speech-bubble'
  | 'screentone'
  | 'liquify'
  | 'vanishing-point'
  | 'mesh-warp'
  | 'puppet-warp'
  | 'refine-edge'
  | 'crop'
  | 'text'
  | 'text-vertical'
  | 'text-frame-link'
  | 'hand'
  | 'zoom'
  | 'rotate-canvas'
  | 'gamut-mask'
  | 'recolor-brush'
  | 'risograph';

export type LayerType =
  | 'raster'
  | 'vector'
  | 'vector-lineart'
  | 'text'
  | 'group'
  | 'adjustment'
  | 'comic-panel';

export type RulerMode =
  | 'none'
  | 'perspective-1pt'
  | 'perspective-2pt'
  | 'perspective-3pt'
  | 'symmetry-vertical'
  | 'symmetry-radial'
  | 'fisheye';

export type WarpPresetId =
  | 'arc'
  | 'arc-lower'
  | 'arc-upper'
  | 'arch'
  | 'bulge'
  | 'shell-lower'
  | 'shell-upper'
  | 'flag'
  | 'wave'
  | 'fish'
  | 'rise'
  | 'fisheye'
  | 'inflate'
  | 'squeeze'
  | 'twist';

export type ThreeDMode = 'extrude' | 'revolve' | 'inflate' | 'rotate';

export type PBRMaterialPreset =
  | 'metal'
  | 'ceramic'
  | 'glass'
  | 'paper'
  | 'clay'
  | 'custom';

export type FXCategory =
  | 'ps-layer-style'
  | 'ps-filter-gallery'
  | 'ps-standard-filter'
  | 'ps-camera-raw'
  | 'ps-neural'
  | 'ai-3d'
  | 'ai-distort-transform'
  | 'ai-path'
  | 'ai-stylize'
  | 'ai-warp'
  | 'ai-convert-shape'
  | 'svg-filter';

export interface FXStackItem {
  id: string;
  category: FXCategory;
  effectKey: string;
  label: string;
  enabled: boolean;
  opacity: number;
  params: Record<string, number | string | boolean>;
}

export interface VectorPoint {
  x: number;
  y: number;
  handleIn?: { x: number; y: number };
  handleOut?: { x: number; y: number };
}

export interface VectorShapeItem {
  id: string;
  kind: 'path' | 'rect' | 'ellipse' | 'polygon' | 'star' | 'speech-bubble' | 'comic-frame';
  points: VectorPoint[];
  closed: boolean;
  fill: string;
  fillGradient?: {
    type: 'linear' | 'radial' | 'mesh';
    stops: { offset: number; color: string }[];
    angle: number;
  };
  stroke: string;
  strokeWidth: number;
  cornerRadius?: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scribble?: boolean;
}

export interface VectorLineartStroke {
  id: string;
  points: { x: number; y: number; width: number; pressure: number }[];
  color: string;
  opacity: number;
}

export interface TextLayerData {
  content: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: number;
  color: string;
  align: 'left' | 'center' | 'right';
  vertical: boolean;
  rubyAnnotations: { base: string; ruby: string }[];
  x: number;
  y: number;
  width: number;
  height: number;
  linkedNextLayerId?: string;
  textWrapPadding: number;
  paragraphStyle: 'body' | 'heading' | 'caption' | 'editorial';
}

export interface CameraRawAdjustments {
  temperature: number; // -100 to 100
  tint: number; // -100 to 100
  exposure: number; // -3 to 3
  contrast: number; // -100 to 100
  highlights: number; // -100 to 100
  shadows: number; // -100 to 100
  whites: number; // -100 to 100
  blacks: number; // -100 to 100
  clarity: number; // -100 to 100
  dehaze: number; // -100 to 100
  hueShift: number; // -180 to 180
  saturation: number; // -100 to 100
  vibrance: number; // -100 to 100
  splitHighlightHue: number;
  splitHighlightSat: number;
  splitShadowHue: number;
  splitShadowSat: number;
  levelsBlack: number; // 0 to 255
  levelsGamma: number; // 0.1 to 3.0
  levelsWhite: number; // 0 to 255
  curveMidpoint: number; // -50 to 50
  gradientMapEnabled: boolean;
  gradientMapColors: string[];
  risographEnabled: boolean;
  risographSpotColors: [string, string];
  risographOffset: number;
}

export interface LayerNode {
  id: string;
  name: string;
  type: LayerType;
  visible: boolean;
  locked: boolean;
  opacity: number; // 0..100
  blendMode: BlendMode;
  clippingMask: boolean;
  hasLayerMask: boolean;
  layerMaskEnabled: boolean;
  parentId: string | null;
  pageIndex: number;
  frameIndex: number; // for animation timeline
  rasterDataUrl?: string;
  vectorShapes: VectorShapeItem[];
  lineartStrokes: VectorLineartStroke[];
  textData?: TextLayerData;
  adjustments?: CameraRawAdjustments;
  fxStack: FXStackItem[];
  svgFilterXml?: string;
}

export interface StyleDimensionWeights {
  hueGamut: number;
  valueContrast: number;
  compositionWhitespace: number;
  brushTexture: number;
  lightingMood: number;
  semanticBackground: number;
  semanticPerson: number;
  semanticEvent: number;
  semanticObject: number;
}

export interface StyleReferenceImage {
  id: string;
  name: string;
  thumbnailDataUrl: string;
  weight: number; // 0..100
  enabled: boolean;
  extractedPalette: string[];
  avgLuminance: number;
  contrastScore: number;
  avgSaturation: number;
  dominantHue: number;
  dimensions: StyleDimensionWeights;
}

export interface StyleConflictQuestion {
  id: string;
  title: string;
  conflictSummary: string;
  options: { id: string; label: string; bias: string }[];
  selectedOptionId: string;
  customNote: string;
}

export interface GamutMaskPoint {
  angle: number; // degrees 0..360
  radius: number; // 0..1
}

export interface MasterStyleDNA {
  id: string;
  name: string;
  createdAt: string;
  primaryColors: string[]; // 60-30-10 sorted
  fullPalette: string[]; // 8-12 swatches
  oklchAnchor: { l: number; c: number; h: number };
  toneCurve: { shadows: number; midtones: number; highlights: number; contrast: number };
  lightingMood: string;
  textureProfile: string;
  compositionDensity: number;
  semanticGuide: {
    background: string;
    person: string;
    event: string;
    object: string;
  };
  commonGenes: string[];
  resolvedConflicts: string[];
  gamutPolygon: GamutMaskPoint[];
}

export interface ColorwayVariant {
  id: string;
  name: string;
  rule: string;
  dominant60: string;
  secondary30: string;
  accent10: string;
  palette: string[];
}

export interface BrushSettings {
  id: string;
  name: string;
  size: number;
  opacity: number;
  flow: number;
  hardness: number;
  spacing: number;
  stabilizer: number; // 0..100
  pressureSize: boolean;
  pressureOpacity: boolean;
  pressureCurve: [number, number]; // control point x,y 0..1
  wetMix: number; // 0..100
  dualBrushEnabled: boolean;
  dualBrushScale: number;
  dualBrushScatter: number;
  screentoneFreq: number;
  screentoneAngle: number;
  drawInsideBoundary: boolean;
  gapClosing: number; // 0..12 px
  eraseToIntersection: boolean;
  customTipName: string | null;
}

export interface SelectionState {
  active: boolean;
  tolerance: number;
  contiguous: boolean;
  mode: 'replace' | 'add' | 'subtract';
  feather: number;
  bounds: { x: number; y: number; width: number; height: number } | null;
  pixelCount: number;
}

export interface PublishingPage {
  id: string;
  name: string;
  masterApplied: boolean;
  notes: string;
}

export interface PreflightIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  detail: string;
  layerId?: string;
}

export interface HistoryTreeNode {
  id: string;
  parentId: string | null;
  label: string;
  timestamp: string;
  layersSnapshot: LayerNode[];
}

export interface BatchWorkshopItem {
  id: string;
  category: '背景' | '人' | '事' | '物';
  prompt: string;
  status: 'idle' | 'generating' | 'done';
  imageDataUrl?: string;
  seed: number;
}

export interface StudioDocument {
  id: string;
  name: string;
  width: number;
  height: number;
  dpi: number;
  unit: DocumentUnit;
  colorMode: ColorMode;
  bleedMm: number;
  safeMarginMm: number;
  backgroundColor: string;
  layers: LayerNode[];
  activeLayerId: string;
  pages: PublishingPage[];
  activePageIndex: number;
  facingSpreads: boolean;
  masterHeader: string;
  masterFooter: string;
  autoPageNumbers: boolean;
  framesCount: number;
  activeFrameIndex: number;
  fps: number;
  onionSkinEnabled: boolean;
  historyNodes: HistoryTreeNode[];
  currentHistoryId: string;
}

export interface ViewportState {
  zoom: number;
  panX: number;
  panY: number;
  rotation: number; // degrees
  viewportLock: ViewportLockMode;
  showRulers: boolean;
  showGrid: boolean;
  showBleed: boolean;
  smartGuides: boolean;
  rulerMode: RulerMode;
  tabletRingsEnabled: boolean;
  stylusOnly: boolean;
}

export interface AIEngineConfig {
  mode: 'offline-mock' | 'cloud-api';
  model: string;
  customEndpoint: string;
  preserveStyleDNA: boolean;
}

export type RightPanelTab =
  | 'appearance'
  | 'brushes'
  | 'adjustments'
  | 'typography'
  | 'rulers'
  | 'history';

export type MobileSheetTab = 'none' | 'layers' | 'color' | 'fx' | 'style' | 'tools';
