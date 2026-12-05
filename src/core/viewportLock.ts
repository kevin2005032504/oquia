import type { ViewportLockMode } from '../types/studio';

export interface ViewportGesturePermissions {
  allowZoom: boolean;
  allowPan: boolean;
  allowRotate: boolean;
  allowDrawing: boolean;
}

/**
 * Pure 3-stage Viewport Lock state machine rules:
 * - 'unlocked': full 120Hz zoom, pan, rotate, and drawing
 * - 'lock-rotation': freezes rotation angle while allowing zoom, pan, and drawing
 * - 'lock-all': blocks wheel zoom, spacebar pan, pinch-zoom, and 2-finger rotate; allows drawing/selection only
 */
export function getViewportGesturePermissions(lock: ViewportLockMode): ViewportGesturePermissions {
  switch (lock) {
    case 'lock-all':
      return { allowZoom: false, allowPan: false, allowRotate: false, allowDrawing: true };
    case 'lock-rotation':
      return { allowZoom: true, allowPan: true, allowRotate: false, allowDrawing: true };
    default:
      return { allowZoom: true, allowPan: true, allowRotate: true, allowDrawing: true };
  }
}

export function toggleQuickViewportLock(current: ViewportLockMode): ViewportLockMode {
  return current === 'lock-all' ? 'unlocked' : 'lock-all';
}

export function getViewportLockLabel(lock: ViewportLockMode): string {
  switch (lock) {
    case 'lock-all':
      return '畫布全鎖定';
    case 'lock-rotation':
      return '僅鎖定旋轉';
    default:
      return '畫布已解鎖';
  }
}

/** Palm rejection filter for Stylus-Only drawing mode */
export function shouldAllowPointerDraw(
  pointerType: string,
  stylusOnly: boolean
): boolean {
  if (!stylusOnly) return true;
  return pointerType === 'pen' || pointerType === 'mouse';
}
