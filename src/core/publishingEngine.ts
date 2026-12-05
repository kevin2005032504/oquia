import type { PreflightIssue, StudioDocument } from '../types/studio';
import { hexToRgb, isOutOfCmykGamut, rgbToCmyk } from './colorEngine';

/**
 * Publishing Preflight Engine:
 * Automatically inspects a StudioDocument for:
 * 1. Print resolution < 300 DPI
 * 2. Text frame overflow
 * 3. RGB colors in CMYK print mode / out-of-gamut swatches
 * 4. High Total Ink Coverage (TAC > 300%)
 * 5. Missing bleed margin for print mode
 */
export function runPublishingPreflight(doc: StudioDocument): PreflightIssue[] {
  const issues: PreflightIssue[] = [];

  if (doc.colorMode === 'CMYK' && doc.dpi < 300) {
    issues.push({
      id: 'pf-dpi-low',
      severity: 'error',
      title: `印刷解析度不足（目前 ${doc.dpi} DPI）`,
      detail: '商業印刷建議至少 300 DPI，請於「檔案 > 調整影像尺寸 / DPI」提升解析度。',
    });
  }

  if (doc.colorMode === 'CMYK' && doc.bleedMm < 3) {
    issues.push({
      id: 'pf-bleed-missing',
      severity: 'warning',
      title: `出血設定低於標準（目前 ${doc.bleedMm} mm）`,
      detail: '印刷裁切建議至少保留 3 mm 出血線以防白邊。',
    });
  }

  for (const layer of doc.layers) {
    if (!layer.visible) continue;

    // Text overflow check
    if (layer.type === 'text' && layer.textData) {
      const t = layer.textData;
      const charsPerLine = Math.max(1, Math.floor((t.vertical ? t.height : t.width) / (t.fontSize * 1.05)));
      const maxLines = Math.max(1, Math.floor((t.vertical ? t.width : t.height) / (t.fontSize * t.lineHeight)));
      const estimatedCapacity = charsPerLine * maxLines;
      if (t.content.length > estimatedCapacity && !t.linkedNextLayerId) {
        issues.push({
          id: `pf-text-overflow-${layer.id}`,
          severity: 'error',
          title: `文字框溢出：「${layer.name}」`,
          detail: `內文字數（${t.content.length} 字）超過框體容量（約 ${estimatedCapacity} 字），建議加大文字框或串接至下一欄。`,
          layerId: layer.id,
        });
      }
      if (doc.colorMode === 'CMYK' && isOutOfCmykGamut(t.color)) {
        issues.push({
          id: `pf-text-gamut-${layer.id}`,
          severity: 'warning',
          title: `文字色超出 CMYK 色域：「${layer.name}」`,
          detail: `色票 ${t.color} 在 CMYK 印刷時將發生彩度壓縮，建議啟用色域遮罩微調。`,
          layerId: layer.id,
        });
      }
    }

    // Vector fill TAC & CMYK gamut check
    for (const shape of layer.vectorShapes) {
      if (!shape.fill || shape.fill === 'none') continue;
      const cmyk = rgbToCmyk(hexToRgb(shape.fill));
      const tac = cmyk.c + cmyk.m + cmyk.y + cmyk.k;
      if (doc.colorMode === 'CMYK' && tac > 300) {
        issues.push({
          id: `pf-tac-${shape.id}`,
          severity: 'warning',
          title: `油墨總覆蓋率過高（${tac}%）：「${layer.name}」`,
          detail: '油墨總覆蓋率 (TAC) 超過 300% 可能導致印刷背印，建議降低暗部四色黑比例。',
          layerId: layer.id,
        });
      } else if (doc.colorMode === 'CMYK' && isOutOfCmykGamut(shape.fill)) {
        issues.push({
          id: `pf-gamut-${shape.id}`,
          severity: 'warning',
          title: `RGB 溢色警告（${shape.fill}）：「${layer.name}」`,
          detail: '此向量填色屬於高彩度 RGB 區域，印刷轉換為 CMYK 後可能略顯暗沉。',
          layerId: layer.id,
        });
      }
    }
  }

  if (issues.length === 0) {
    issues.push({
      id: 'pf-all-pass',
      severity: 'info',
      title: '印前檢查全數通過',
      detail: `色彩模式 ${doc.colorMode} · ${doc.dpi} DPI · 無文字溢出與溢色風險。`,
    });
  }

  return issues;
}
