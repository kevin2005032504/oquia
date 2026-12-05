/**
 * Lightweight runtime bridge for non-serializable binary buffers
 * (live composite canvas element, active selection Uint8Array mask, and canvas redraw hooks)
 * so Zustand + Immer stays blazingly fast and serializable.
 */
interface CanvasBridgeState {
  compositeCanvas: HTMLCanvasElement | null;
  selectionMask: Uint8Array | null;
  selectionWidth: number;
  selectionHeight: number;
  listeners: Set<() => void>;
}

const bridge: CanvasBridgeState = {
  compositeCanvas: null,
  selectionMask: null,
  selectionWidth: 0,
  selectionHeight: 0,
  listeners: new Set(),
};

export function registerCompositeCanvas(canvas: HTMLCanvasElement | null) {
  bridge.compositeCanvas = canvas;
}

export function getCompositeCanvas(): HTMLCanvasElement | null {
  return bridge.compositeCanvas;
}

export function setLiveSelectionMask(mask: Uint8Array | null, width = 0, height = 0) {
  bridge.selectionMask = mask;
  bridge.selectionWidth = width;
  bridge.selectionHeight = height;
  bridge.listeners.forEach((fn) => fn());
}

export function getLiveSelectionMask(): {
  mask: Uint8Array | null;
  width: number;
  height: number;
} {
  return {
    mask: bridge.selectionMask,
    width: bridge.selectionWidth,
    height: bridge.selectionHeight,
  };
}

export function subscribeSelectionMask(fn: () => void): () => void {
  bridge.listeners.add(fn);
  return () => bridge.listeners.delete(fn);
}
