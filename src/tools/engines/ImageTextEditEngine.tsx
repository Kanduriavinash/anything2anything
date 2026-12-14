import { useCallback, useEffect, useRef, useState } from 'react';
import { createWorker, PSM } from 'tesseract.js';
import { Download, Eye, EyeOff, Move, Pencil, Plus, ScanText, Sparkles, Trash2 } from 'lucide-react';
import { DropFileArea } from '../../components/common/DropFileArea';
import { downloadBlob, loadImageFromFile, stripExt } from '../../utils/download';

type EraseMethod = 'solid' | 'inpaint' | 'blur' | 'none';
type TextAlignMode = 'left' | 'center' | 'right';

interface TextPatch {
  id: string;
  // Erase / bounding box normalized 0..1
  nx: number;
  ny: number;
  nw: number;
  nh: number;
  originalText: string;
  text: string;
  fontSizePx: number;
  fontFamily: string;
  fontWeight: number;
  italic: boolean;
  letterSpacingPx: number;
  align: TextAlignMode;
  textColor: string;
  eraseMethod: EraseMethod;
  bgColor: string;
  paddingPx: number;
  // Position shift in native image pixels (moved freely via cursor)
  offsetX: number;
  offsetY: number;
}

const FONT_OPTIONS = [
  { label: 'Auto UI Sans (Segoe / SF / Inter)', value: "system-ui, -apple-system, 'Segoe UI', Inter, Roboto, sans-serif" },
  { label: 'Inter', value: "'Inter', system-ui, sans-serif" },
  { label: 'Roboto', value: "'Roboto', Arial, sans-serif" },
  { label: 'Arial / Helvetica', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Space Grotesk', value: "'Space Grotesk', sans-serif" },
  { label: 'JetBrains Mono', value: "'JetBrains Mono', monospace" },
  { label: 'Consolas / Courier Mono', value: "Consolas, 'Courier New', monospace" },
  { label: 'Segoe UI', value: "'Segoe UI', Tahoma, sans-serif" },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Tahoma', value: 'Tahoma, Geneva, sans-serif' },
  { label: 'Georgia Serif', value: 'Georgia, serif' },
  { label: 'Times New Roman', value: "'Times New Roman', Times, serif" },
  { label: 'Impact Bold', value: 'Impact, sans-serif' },
];

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0')).join('')}`;
}

function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/**
 * Samples background color strictly from the middle vertical band just left/right of the text box
 * so thin horizontal table borders / divider lines above and below the row NEVER pollute the sampled background.
 * Also measures true glyph cap-height and stroke density to match original font size and weight (300–700).
 */
function analyzeRegionStyle(
  imgEl: HTMLImageElement,
  nx: number,
  ny: number,
  nw: number,
  nh: number
): {
  bgColor: string;
  textColor: string;
  isUniformBg: boolean;
  fontWeight: number;
  estimatedFontPx: number;
} {
  const c = document.createElement('canvas');
  c.width = imgEl.naturalWidth;
  c.height = imgEl.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(imgEl, 0, 0);

  const bx = Math.max(0, Math.floor(nx * c.width));
  const by = Math.max(0, Math.floor(ny * c.height));
  const bw = Math.max(4, Math.min(c.width - bx, Math.ceil(nw * c.width)));
  const bh = Math.max(4, Math.min(c.height - by, Math.ceil(nh * c.height)));

  // Sample middle 50% height on left/right strips + interior corners (avoids top/bottom divider lines)
  const midY0 = by + Math.floor(bh * 0.2);
  const midY1 = Math.max(midY0 + 1, by + Math.ceil(bh * 0.8));
  const brList: number[] = [];
  const bgList: number[] = [];
  const bbList: number[] = [];

  const leftSampleX = Math.max(0, bx - 4);
  const rightSampleX = Math.min(c.width - 1, bx + bw + 3);
  for (let y = midY0; y < midY1; y += 1) {
    for (const sx of [leftSampleX, Math.min(c.width - 1, leftSampleX + 1), rightSampleX, Math.max(0, rightSampleX - 1)]) {
      const d = ctx.getImageData(sx, y, 1, 1).data;
      brList.push(d[0]);
      bgList.push(d[1]);
      bbList.push(d[2]);
    }
  }

  // Fallback to box edges if box is flush against canvas edges
  if (brList.length === 0) {
    const d = ctx.getImageData(bx, by, 1, 1).data;
    brList.push(d[0]);
    bgList.push(d[1]);
    bbList.push(d[2]);
  }

  const medR = median(brList);
  const medG = median(bgList);
  const medB = median(bbList);

  let varSum = 0;
  for (let i = 0; i < brList.length; i += 1) {
    varSum += Math.abs(brList[i] - medR) + Math.abs(bgList[i] - medG) + Math.abs(bbList[i] - medB);
  }
  const avgDev = brList.length ? varSum / brList.length : 0;
  const isUniformBg = avgDev < 20;

  // Inspect pixels inside the central 80% height of the box to measure true glyph height, ink color & stroke thickness
  const innerY0 = by + Math.floor(bh * 0.08);
  const innerH = Math.max(2, Math.ceil(bh * 0.84));
  const inner = ctx.getImageData(bx, innerY0, bw, innerH).data;
  const candidates: Array<{ dist: number; r: number; g: number; b: number }> = [];
  let minGlyphRow = innerH;
  let maxGlyphRow = 0;
  let inkPixels = 0;

  for (let py = 0; py < innerH; py += 1) {
    let rowHasInk = false;
    for (let px = 0; px < bw; px += 1) {
      const i = (py * bw + px) * 4;
      const dist = Math.hypot(inner[i] - medR, inner[i + 1] - medG, inner[i + 2] - medB);
      if (dist > 40) {
        rowHasInk = true;
        inkPixels += 1;
        candidates.push({ dist, r: inner[i], g: inner[i + 1], b: inner[i + 2] });
      }
    }
    if (rowHasInk) {
      if (py < minGlyphRow) minGlyphRow = py;
      if (py > maxGlyphRow) maxGlyphRow = py;
    }
  }

  const glyphSpanPx = maxGlyphRow >= minGlyphRow ? maxGlyphRow - minGlyphRow + 1 : bh * 0.72;
  const estimatedFontPx = Math.max(11, Math.round(glyphSpanPx / 0.74));

  const inkDensity = (bw * innerH) > 0 ? inkPixels / (bw * innerH) : 0.16;
  const fontWeight = inkDensity >= 0.38 ? 700 : inkDensity >= 0.31 ? 600 : 400;

  candidates.sort((a, b) => b.dist - a.dist);
  const top = candidates.slice(0, Math.max(1, Math.floor(candidates.length * 0.25)));
  const avgTr = top.length ? top.reduce((s, p) => s + p.r, 0) / top.length : medR > 128 ? 18 : 235;
  const avgTg = top.length ? top.reduce((s, p) => s + p.g, 0) / top.length : medG > 128 ? 24 : 235;
  const avgTb = top.length ? top.reduce((s, p) => s + p.b, 0) / top.length : medB > 128 ? 38 : 235;

  return {
    bgColor: rgbToHex(medR, medG, medB),
    textColor: rgbToHex(avgTr, avgTg, avgTb),
    isUniformBg,
    fontWeight,
    estimatedFontPx,
  };
}

/**
 * Horizontal row-wise clean perimeter inpaint:
 * interpolates left & right margin colors across each horizontal scanline independently
 * so top/bottom border lines NEVER bleed vertically into the erased text zone.
 */
function inpaintHorizontalRows(
  ctx: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const rx = Math.max(1, Math.floor(x));
  const ry = Math.max(0, Math.floor(y));
  const rw = Math.max(2, Math.min(cw - rx - 1, Math.ceil(w)));
  const rh = Math.max(2, Math.min(ch - ry, Math.ceil(h)));

  const leftCol = ctx.getImageData(Math.max(0, rx - 2), ry, 1, rh).data;
  const rightCol = ctx.getImageData(Math.min(cw - 1, rx + rw + 2), ry, 1, rh).data;

  // Compute median background from both edge strips to reject glyph/border outliers
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  for (let py = 0; py < rh; py += 1) {
    const li = py * 4;
    rs.push(leftCol[li], rightCol[li]);
    gs.push(leftCol[li + 1], rightCol[li + 1]);
    bs.push(leftCol[li + 2], rightCol[li + 2]);
  }
  const medR = median(rs);
  const medG = median(gs);
  const medB = median(bs);

  const patch = ctx.createImageData(rw, rh);
  const d = patch.data;

  for (let py = 0; py < rh; py += 1) {
    const li = py * 4;
    const lDev = Math.hypot(leftCol[li] - medR, leftCol[li + 1] - medG, leftCol[li + 2] - medB);
    const rDev = Math.hypot(rightCol[li] - medR, rightCol[li + 1] - medG, rightCol[li + 2] - medB);
    const lr = lDev > 28 ? medR : leftCol[li];
    const lg = lDev > 28 ? medG : leftCol[li + 1];
    const lb = lDev > 28 ? medB : leftCol[li + 2];
    const rr = rDev > 28 ? medR : rightCol[li];
    const rg = rDev > 28 ? medG : rightCol[li + 1];
    const rb = rDev > 28 ? medB : rightCol[li + 2];
    for (let px = 0; px < rw; px += 1) {
      const tx = px / Math.max(1, rw - 1);
      const oi = (py * rw + px) * 4;
      d[oi] = Math.round(lr * (1 - tx) + rr * tx);
      d[oi + 1] = Math.round(lg * (1 - tx) + rg * tx);
      d[oi + 2] = Math.round(lb * (1 - tx) + rb * tx);
      d[oi + 3] = 255;
    }
  }
  ctx.putImageData(patch, rx, ry);
}

/**
 * Dual-polarity contrast normalization for OCR:
 * handles BOTH dark-text-on-light AND light-text-on-dark (like white/gray text on dark #17191c UI)
 * plus colored text (green/red/amber) so Tesseract reads every UI screenshot cleanly.
 */
function buildContrastEnhancedCanvas(imgEl: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = imgEl.naturalWidth;
  c.height = imgEl.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(imgEl, 0, 0);
  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  const d = imgData.data;

  for (let y = 0; y < c.height; y += 1) {
    const edgeIdx = (y * c.width + Math.min(3, c.width - 1)) * 4;
    const bgR = d[edgeIdx];
    const bgG = d[edgeIdx + 1];
    const bgB = d[edgeIdx + 2];
    for (let x = 0; x < c.width; x += 1) {
      const i = (y * c.width + x) * 4;
      const dist = Math.max(
        Math.abs(d[i] - bgR),
        Math.abs(d[i + 1] - bgG),
        Math.abs(d[i + 2] - bgB)
      );
      const v = dist > 42 ? 0 : 255;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return c;
}

type DragInteraction =
  | { kind: 'create'; sx: number; sy: number; cx: number; cy: number }
  | { kind: 'move-text'; id: string; startClientX: number; startClientY: number; origOffX: number; origOffY: number }
  | { kind: 'resize-right'; id: string; startClientX: number; origNx: number; origNw: number }
  | { kind: 'resize-left'; id: string; startClientX: number; origNx: number; origNw: number };

export function ImageTextEditEngine() {
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('image.png');
  const [patches, setPatches] = useState<TextPatch[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showGuides, setShowGuides] = useState(true);
  const ocrRunIdRef = useRef(0);
  const [interaction, setInteraction] = useState<DragInteraction | null>(null);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [exportFmt, setExportFmt] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [canvasScale, setCanvasScale] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);

  const selectedPatch = patches.find((p) => p.id === selectedId) ?? null;
  const editingPatch = patches.find((p) => p.id === editingId) ?? null;

  const updatePatch = useCallback((id: string, partial: Partial<TextPatch>) => {
    setPatches((prev) => prev.map((p) => (p.id === id ? { ...p, ...partial } : p)));
  }, []);

  useEffect(() => {
    if (editingId) {
      setTimeout(() => {
        inlineInputRef.current?.focus();
        inlineInputRef.current?.select();
      }, 10);
    }
  }, [editingId]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !imgEl) return;
    const updateScale = () => {
      const targetW = imgEl.naturalWidth || c.width;
      if (targetW > 0 && c.clientWidth > 0) {
        setCanvasScale(c.clientWidth / targetW);
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(c);
    return () => ro.disconnect();
  }, [imgEl]);

  // Arrow-key fine positioning when a block is selected (and not typing inside an input)
  useEffect(() => {
    if (!selectedId || editingId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const step = e.shiftKey ? 5 : 1;
      const target = patches.find((p) => p.id === selectedId);
      if (!target) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        updatePatch(selectedId, { offsetX: target.offsetX - step });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        updatePatch(selectedId, { offsetX: target.offsetX + step });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        updatePatch(selectedId, { offsetY: target.offsetY - step });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        updatePatch(selectedId, { offsetY: target.offsetY + step });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, editingId, patches, updatePatch]);

  const runOcrOnImage = useCallback(async (targetImg: HTMLImageElement) => {
    const runId = ++ocrRunIdRef.current;
    setOcrBusy(true);
    setOcrStatus('Scanning text & sampling original fonts/colors...');
    let worker: Awaited<ReturnType<typeof createWorker>> | null = null;
    try {
      // Scale small screenshots 2x for super-accurate OCR on 12–16px UI fonts
      const scaleUp = targetImg.naturalWidth < 700 ? 2 : 1;
      const rawCanvas = document.createElement('canvas');
      rawCanvas.width = targetImg.naturalWidth * scaleUp;
      rawCanvas.height = targetImg.naturalHeight * scaleUp;
      rawCanvas.getContext('2d')!.drawImage(targetImg, 0, 0, rawCanvas.width, rawCanvas.height);

      const enhanced = buildContrastEnhancedCanvas(targetImg);
      const enhancedScaled = document.createElement('canvas');
      enhancedScaled.width = rawCanvas.width;
      enhancedScaled.height = rawCanvas.height;
      enhancedScaled.getContext('2d')!.drawImage(enhanced, 0, 0, enhancedScaled.width, enhancedScaled.height);

      worker = await createWorker('eng', 1, {
        logger: (m) => {
          if (runId !== ocrRunIdRef.current) return;
          if (m.status) {
            const pct = typeof m.progress === 'number' ? ` ${Math.round(m.progress * 100)}%` : '';
            setOcrStatus(`Detecting text: ${m.status}${pct}`);
          }
        },
      });
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });

      const [resRaw, resEnhanced] = await Promise.all([
        worker.recognize(rawCanvas, {}, { blocks: true, text: true }),
        worker.recognize(enhancedScaled, {}, { blocks: true, text: true }),
      ]);
      if (runId !== ocrRunIdRef.current) return;

      const rawLines: Array<{ text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }> = [];
      for (const res of [resRaw, resEnhanced]) {
        for (const block of res.data.blocks ?? []) {
          for (const para of block.paragraphs ?? []) {
            for (const line of para.lines ?? []) {
              const t = line.text.trim();
              if (t && line.confidence > 20 && line.bbox.x1 - line.bbox.x0 > 6 && line.bbox.y1 - line.bbox.y0 > 6) {
                rawLines.push({
                  text: t,
                  bbox: {
                    x0: line.bbox.x0 / scaleUp,
                    y0: line.bbox.y0 / scaleUp,
                    x1: line.bbox.x1 / scaleUp,
                    y1: line.bbox.y1 / scaleUp,
                  },
                });
              }
            }
          }
        }
      }

      const merged: typeof rawLines = [];
      for (const cand of rawLines) {
        const overlaps = merged.find((existing) => {
          const ix0 = Math.max(existing.bbox.x0, cand.bbox.x0);
          const iy0 = Math.max(existing.bbox.y0, cand.bbox.y0);
          const ix1 = Math.min(existing.bbox.x1, cand.bbox.x1);
          const iy1 = Math.min(existing.bbox.y1, cand.bbox.y1);
          if (ix1 <= ix0 || iy1 <= iy0) return false;
          const inter = (ix1 - ix0) * (iy1 - iy0);
          const minArea = Math.min(
            (existing.bbox.x1 - existing.bbox.x0) * (existing.bbox.y1 - existing.bbox.y0),
            (cand.bbox.x1 - cand.bbox.x0) * (cand.bbox.y1 - cand.bbox.y0)
          );
          return inter / Math.max(1, minArea) > 0.38;
        });
        if (!overlaps) merged.push(cand);
      }

      const detected: TextPatch[] = merged.map(({ text, bbox }) => {
        const { x0, y0, x1, y1 } = bbox;
        const nx = Math.max(0, (x0 - 3) / targetImg.naturalWidth);
        const ny = Math.max(0, (y0 - 2) / targetImg.naturalHeight);
        const nw = Math.min(1 - nx, (x1 - x0 + 8) / targetImg.naturalWidth);
        const nh = Math.min(1 - ny, (y1 - y0 + 4) / targetImg.naturalHeight);
        const { bgColor, textColor, isUniformBg, fontWeight, estimatedFontPx } = analyzeRegionStyle(
          targetImg,
          nx,
          ny,
          nw,
          nh
        );
        return {
          id: crypto.randomUUID(),
          nx,
          ny,
          nw,
          nh,
          originalText: text,
          text,
          fontSizePx: estimatedFontPx,
          fontFamily: FONT_OPTIONS[0].value,
          fontWeight,
          italic: false,
          letterSpacingPx: 0,
          align: 'left',
          textColor,
          eraseMethod: isUniformBg ? 'solid' : 'inpaint',
          bgColor,
          paddingPx: 2,
          offsetX: 0,
          offsetY: 0,
        };
      });

      if (runId !== ocrRunIdRef.current) return;
      if (detected.length === 0) {
        setOcrStatus('No text auto-detected. Drag over any text on the image to edit it.');
      } else {
        setPatches(detected);
        setOcrStatus(
          `Detected ${detected.length} text block(s). Double-click any text to edit inline, or drag a selected block with your cursor to reposition it.`
        );
      }
    } catch (err) {
      if (runId === ocrRunIdRef.current) {
        setOcrStatus(
          `Auto-OCR unavailable (${err instanceof Error ? err.message : 'offline'}). Drag directly over any text on the image to edit it.`
        );
      }
    } finally {
      if (worker) {
        await worker.terminate().catch(() => {});
      }
      if (runId === ocrRunIdRef.current) {
        setOcrBusy(false);
      }
    }
  }, []);

  const handleFiles = useCallback(
    async (files: File[]) => {
      const f = files[0];
      if (!f) return;
      try {
        const loaded = await loadImageFromFile(f);
        setFileName(f.name);
        setImgEl(loaded);
        setPatches([]);
        setSelectedId(null);
        setEditingId(null);
        void runOcrOnImage(loaded);
      } catch {
        setOcrStatus('Unsupported or corrupted image file.');
      }
    },
    [runOcrOnImage]
  );

  const loadSampleTextImage = async () => {
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 540;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 960, 540);
    grad.addColorStop(0, '#0b1320');
    grad.addColorStop(1, '#0f2922');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(90, 75, 780, 390, 18);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 42px Arial, sans-serif';
    ctx.fillText('INVOICE #A2A-204', 140, 165);

    ctx.fillStyle = '#475569';
    ctx.font = '26px Arial, sans-serif';
    ctx.fillText('CLIENT: ACME CORP', 140, 235);
    ctx.fillText('STATUS: PENDING', 140, 290);

    ctx.fillStyle = '#059669';
    ctx.font = 'bold 44px Arial, sans-serif';
    ctx.fillText('TOTAL: $499.00', 140, 385);

    const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
    await handleFiles([new File([blob], 'sample-invoice-text.png', { type: 'image/png' })]);
  };

  // Global mouse move/up for smooth cursor dragging & box edge resizing
  useEffect(() => {
    if (!interaction || !imgEl || !canvasRef.current) return;
    const c = canvasRef.current;

    const onMove = (e: MouseEvent) => {
      const rect = c.getBoundingClientRect();
      if (interaction.kind === 'create') {
        const cx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const cy = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        setInteraction({ ...interaction, cx, cy });
      } else if (interaction.kind === 'move-text') {
        const dx = (e.clientX - interaction.startClientX) / Math.max(0.05, canvasScale);
        const dy = (e.clientY - interaction.startClientY) / Math.max(0.05, canvasScale);
        updatePatch(interaction.id, {
          offsetX: Math.round(interaction.origOffX + dx),
          offsetY: Math.round(interaction.origOffY + dy),
        });
      } else if (interaction.kind === 'resize-right') {
        const dNorm = (e.clientX - interaction.startClientX) / Math.max(1, rect.width);
        updatePatch(interaction.id, { nw: Math.max(0.02, Math.min(1 - interaction.origNx, interaction.origNw + dNorm)) });
      } else if (interaction.kind === 'resize-left') {
        const dNorm = (e.clientX - interaction.startClientX) / Math.max(1, rect.width);
        const nextNx = Math.max(0, Math.min(interaction.origNx + interaction.origNw - 0.02, interaction.origNx + dNorm));
        const nextNw = interaction.origNw - (nextNx - interaction.origNx);
        updatePatch(interaction.id, { nx: nextNx, nw: nextNw });
      }
    };

    const onUp = () => {
      if (interaction.kind === 'create') {
        const nx = Math.min(interaction.sx, interaction.cx);
        const ny = Math.min(interaction.sy, interaction.cy);
        const nw = Math.abs(interaction.cx - interaction.sx);
        const nh = Math.abs(interaction.cy - interaction.sy);
        if (nw >= 0.012 && nh >= 0.012) {
          const { bgColor, textColor, isUniformBg, fontWeight, estimatedFontPx } = analyzeRegionStyle(
            imgEl,
            nx,
            ny,
            nw,
            nh
          );
          const newId = crypto.randomUUID();
          setPatches((prev) => [
            ...prev,
            {
              id: newId,
              nx,
              ny,
              nw,
              nh,
              originalText: '',
              text: 'NEW TEXT',
              fontSizePx: estimatedFontPx,
              fontFamily: FONT_OPTIONS[0].value,
              fontWeight,
              italic: false,
              letterSpacingPx: 0,
              align: 'left',
              textColor,
              eraseMethod: isUniformBg ? 'solid' : 'inpaint',
              bgColor,
              paddingPx: 2,
              offsetX: 0,
              offsetY: 0,
            },
          ]);
          setSelectedId(newId);
          setEditingId(newId);
        }
      }
      setInteraction(null);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [interaction, imgEl, canvasScale, updatePatch]);

  const renderComposition = useCallback(
    (includeGuides: boolean, activeInlineEditId: string | null) => {
      const canvas = canvasRef.current;
      if (!canvas || !imgEl) return;
      const cw = imgEl.naturalWidth;
      const ch = imgEl.naturalHeight;
      canvas.width = cw;
      canvas.height = ch;

      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(imgEl, 0, 0, cw, ch);

      for (const p of patches) {
        const px = p.nx * cw - p.paddingPx;
        const py = p.ny * ch - p.paddingPx;
        const pw = p.nw * cw + p.paddingPx * 2;
        const ph = p.nh * ch + p.paddingPx * 2;

        const isCurrentlyTyping = p.id === activeInlineEditId;
        const moved = p.offsetX !== 0 || p.offsetY !== 0;
        const modified = p.text !== p.originalText || p.originalText === '' || isCurrentlyTyping || moved;

        if (modified) {
          if (p.eraseMethod === 'solid') {
            ctx.fillStyle = p.bgColor;
            ctx.fillRect(px, py, pw, ph);
          } else if (p.eraseMethod === 'inpaint') {
            inpaintHorizontalRows(ctx, cw, ch, px, py, pw, ph);
          } else if (p.eraseMethod === 'blur') {
            ctx.save();
            ctx.beginPath();
            ctx.rect(px, py, pw, ph);
            ctx.clip();
            ctx.filter = 'blur(10px)';
            ctx.drawImage(imgEl, 0, 0, cw, ch);
            ctx.restore();
            ctx.filter = 'none';
          }

          if (!isCurrentlyTyping) {
            ctx.save();
            ctx.fillStyle = p.textColor;
            ctx.font = `${p.italic ? 'italic ' : ''}${p.fontWeight} ${p.fontSizePx}px ${p.fontFamily}`;
            if ('letterSpacing' in ctx) {
              (ctx as unknown as { letterSpacing: string }).letterSpacing = `${p.letterSpacingPx}px`;
            }
            ctx.textBaseline = 'middle';
            ctx.textAlign = p.align;
            const anchorX =
              p.align === 'center'
                ? p.nx * cw + (p.nw * cw) / 2 + p.offsetX
                : p.align === 'right'
                  ? p.nx * cw + p.nw * cw + p.offsetX
                  : p.nx * cw + p.offsetX;
            const lines = p.text.split('\n');
            const lineHeight = p.fontSizePx * 1.15;
            const startY = p.ny * ch + (p.nh * ch) / 2 - ((lines.length - 1) * lineHeight) / 2 + p.offsetY;
            lines.forEach((ln, idx) => ctx.fillText(ln, anchorX, startY + idx * lineHeight));
            ctx.restore();
          }
        }
      }

      if (includeGuides && interaction?.kind === 'create') {
        ctx.save();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = Math.max(2, cw / 420);
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(
          Math.min(interaction.sx, interaction.cx) * cw,
          Math.min(interaction.sy, interaction.cy) * ch,
          Math.abs(interaction.cx - interaction.sx) * cw,
          Math.abs(interaction.cy - interaction.sy) * ch
        );
        ctx.restore();
      }
    },
    [imgEl, patches, interaction]
  );

  useEffect(() => {
    renderComposition(showGuides, editingId);
  }, [renderComposition, showGuides, editingId]);

  const handleExport = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setEditingId(null);
    setTimeout(() => {
      renderComposition(false, null);
      canvas.toBlob(
        (b) => {
          renderComposition(showGuides, null);
          if (!b) return;
          const ext = exportFmt === 'image/png' ? 'png' : exportFmt === 'image/jpeg' ? 'jpg' : 'webp';
          downloadBlob(b, `${stripExt(fileName)}-edited.${ext}`);
        },
        exportFmt,
        0.95
      );
    }, 20);
  };

  return (
    <div className="space-y-4">
      {!imgEl ? (
        <DropFileArea
          accept="image/*"
          label="Drop any image — click text directly to drag/reposition, change font & size, or double-click to edit"
          sublabel="Auto-detects fonts & colors · Drag text blocks with your cursor · Clean border-safe erase"
          onFiles={(fs) => void handleFiles(fs)}
        >
          <button
            type="button"
            onClick={() => void loadSampleTextImage()}
            className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            <span>Try sample image</span>
          </button>
        </DropFileArea>
      ) : (
        <div className="space-y-3">
          {/* Top Action Toolbar */}
          <div className="terminal-panel rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={ocrBusy}
                onClick={() => void runOcrOnImage(imgEl)}
                className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer"
              >
                <ScanText className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
                <span>{ocrBusy ? 'Scanning text...' : 'Rescan text'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowGuides((s) => !s)}
                className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded cursor-pointer"
              >
                {showGuides ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{showGuides ? 'Boxes on' : 'Clean preview'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = crypto.randomUUID();
                  setPatches((prev) => [
                    ...prev,
                    {
                      id,
                      nx: 0.25,
                      ny: 0.4,
                      nw: 0.35,
                      nh: 0.1,
                      originalText: '',
                      text: 'NEW TEXT',
                      fontSizePx: Math.max(16, Math.round(imgEl.naturalHeight * 0.055)),
                      fontFamily: FONT_OPTIONS[0].value,
                      fontWeight: 400,
                      italic: false,
                      letterSpacingPx: 0,
                      align: 'left',
                      textColor: '#10b981',
                      eraseMethod: 'none',
                      bgColor: '#0b1017',
                      paddingPx: 2,
                      offsetX: 0,
                      offsetY: 0,
                    },
                  ]);
                  setSelectedId(id);
                  setEditingId(id);
                }}
                className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add text</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setImgEl(null)}
                className="terminal-btn-secondary px-2.5 py-1.5 rounded text-[11px] cursor-pointer"
              >
                Change image
              </button>
              <select
                value={exportFmt}
                onChange={(e) => setExportFmt(e.target.value as typeof exportFmt)}
                className="terminal-input px-2 py-1.5 rounded text-[11px]"
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/webp">WebP</option>
              </select>
              <button
                type="button"
                onClick={handleExport}
                className="terminal-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download image</span>
              </button>
            </div>
          </div>

          {/* Font, Weight, Size, Spacing, Color & Erase Controls Bar */}
          {selectedPatch && (
            <div className="terminal-panel rounded-lg p-2.5 flex flex-wrap items-center gap-2 font-mono text-xs border border-[var(--accent-emerald)]/60">
              <button
                type="button"
                onClick={() => setEditingId(selectedPatch.id)}
                className="terminal-btn-primary inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                <span>Edit text</span>
              </button>

              <select
                aria-label="Font Family"
                value={selectedPatch.fontFamily}
                onChange={(e) => updatePatch(selectedPatch.id, { fontFamily: e.target.value })}
                className="terminal-input px-2 py-1 rounded text-[11px] max-w-52"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.label} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Font Weight"
                value={selectedPatch.fontWeight}
                onChange={(e) => updatePatch(selectedPatch.id, { fontWeight: Number(e.target.value) })}
                className="terminal-input px-2 py-1 rounded text-[11px]"
              >
                <option value={300}>300 Light</option>
                <option value={400}>400 Regular</option>
                <option value={500}>500 Medium</option>
                <option value={600}>600 SemiBold</option>
                <option value={700}>700 Bold</option>
                <option value={800}>800 Heavy</option>
              </select>

              <label className="inline-flex items-center gap-1">
                <span className="text-[10px] text-[var(--text-muted)]">SIZE</span>
                <input
                  type="range"
                  min={8}
                  max={160}
                  value={selectedPatch.fontSizePx}
                  onChange={(e) => updatePatch(selectedPatch.id, { fontSizePx: Number(e.target.value) })}
                  className="w-20 accent-[var(--accent-emerald)]"
                />
                <input
                  type="number"
                  min={8}
                  max={300}
                  value={selectedPatch.fontSizePx}
                  onChange={(e) => updatePatch(selectedPatch.id, { fontSizePx: Math.max(8, Number(e.target.value)) })}
                  className="terminal-input w-14 px-1.5 py-1 rounded text-[11px]"
                />
              </label>

              <label className="inline-flex items-center gap-1">
                <span className="text-[10px] text-[var(--text-muted)]">TRACK</span>
                <input
                  type="number"
                  min={-5}
                  max={25}
                  step={0.5}
                  value={selectedPatch.letterSpacingPx}
                  onChange={(e) => updatePatch(selectedPatch.id, { letterSpacingPx: Number(e.target.value) })}
                  className="terminal-input w-14 px-1.5 py-1 rounded text-[11px]"
                />
              </label>

              <button
                type="button"
                onClick={() => updatePatch(selectedPatch.id, { italic: !selectedPatch.italic })}
                className={`px-2 py-1 rounded border italic cursor-pointer ${
                  selectedPatch.italic
                    ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                    : 'terminal-btn-secondary'
                }`}
              >
                I
              </button>

              <label className="inline-flex items-center gap-1" title="Text Color">
                <span className="text-[10px] text-[var(--text-muted)]">TXT</span>
                <input
                  type="color"
                  value={selectedPatch.textColor}
                  onChange={(e) => updatePatch(selectedPatch.id, { textColor: e.target.value })}
                  className="w-7 h-7 rounded cursor-pointer"
                />
              </label>

              <select
                aria-label="Erase Method"
                value={selectedPatch.eraseMethod}
                onChange={(e) => updatePatch(selectedPatch.id, { eraseMethod: e.target.value as EraseMethod })}
                className="terminal-input px-2 py-1 rounded text-[11px]"
              >
                <option value="solid">Solid Fill Erase</option>
                <option value="inpaint">Row Gradient Inpaint</option>
                <option value="blur">Soft Blur</option>
                <option value="none">No Erase</option>
              </select>

              {selectedPatch.eraseMethod === 'solid' && (
                <label className="inline-flex items-center gap-1" title="Background Patch Color">
                  <span className="text-[10px] text-[var(--text-muted)]">BG</span>
                  <input
                    type="color"
                    value={selectedPatch.bgColor}
                    onChange={(e) => updatePatch(selectedPatch.id, { bgColor: e.target.value })}
                    className="w-7 h-7 rounded cursor-pointer"
                  />
                </label>
              )}

              <label className="inline-flex items-center gap-1" title="Erase Padding">
                <span className="text-[10px] text-[var(--text-muted)]">PAD</span>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={selectedPatch.paddingPx}
                  onChange={(e) => updatePatch(selectedPatch.id, { paddingPx: Math.max(0, Math.min(30, Number(e.target.value) || 0)) })}
                  className="terminal-input w-12 px-1.5 py-1 rounded text-[11px]"
                />
              </label>

              <span className="text-[10px] text-[var(--text-muted)]">
                POS({selectedPatch.offsetX},{selectedPatch.offsetY})
              </span>

              {(selectedPatch.offsetX !== 0 || selectedPatch.offsetY !== 0) && (
                <button
                  type="button"
                  onClick={() => updatePatch(selectedPatch.id, { offsetX: 0, offsetY: 0 })}
                  className="terminal-btn-secondary px-2 py-1 rounded text-[10px] cursor-pointer"
                >
                  RESET_POS
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setPatches((prev) => prev.filter((p) => p.id !== selectedPatch.id));
                  setSelectedId(null);
                  setEditingId(null);
                }}
                className="ml-auto terminal-btn-secondary inline-flex items-center gap-1 px-2 py-1 rounded text-[var(--accent-danger)] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>DEL</span>
              </button>
            </div>
          )}

          {ocrStatus && (
            <div className="px-3 py-2 rounded bg-[var(--accent-emerald-dim)] border border-[var(--accent-emerald)] font-mono text-xs text-[var(--accent-emerald-bright)]">
              {ocrStatus}
            </div>
          )}

          {/* Direct Interactive Image Canvas */}
          <div className="terminal-panel rounded-lg p-3 bg-[var(--bg-input)] flex flex-col items-center">
            <div className="relative inline-block max-w-full select-none">
              <canvas
                ref={canvasRef}
                onMouseDown={(e) => {
                  setEditingId(null);
                  setSelectedId(null);
                  const rect = e.currentTarget.getBoundingClientRect();
                  const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                  setInteraction({ kind: 'create', sx: nx, sy: ny, cx: nx, cy: ny });
                }}
                className="block w-auto h-auto max-w-full max-h-[68vh] object-contain cursor-crosshair rounded"
              />

              {/* Direct Click/Drag/Resize Overlays over Detected/Created Text Blocks */}
              {patches.map((p) => {
                const isEditing = p.id === editingId;
                const isSelected = p.id === selectedId;
                if (isEditing) return null;

                const cw = imgEl.naturalWidth || 1;
                const ch = imgEl.naturalHeight || 1;
                const ratio = p.originalText ? p.text.length / Math.max(1, p.originalText.length) : 1;
                const hitW = Math.min((1 - p.nx) * 100, Math.max(p.nw * 100, p.nw * 100 * ratio));
                // Overlay box moves visually with offsetX/offsetY so cursor dragging stays locked to the text block!
                const leftPct = Math.max(0, Math.min(95, (p.nx + p.offsetX / cw) * 100));
                const topPct = Math.max(0, Math.min(95, (p.ny + p.offsetY / ch) * 100));

                return (
                  <div
                    key={p.id}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: `${hitW}%`,
                      height: `${p.nh * 100}%`,
                    }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      setSelectedId(p.id);
                      // Start dragging text block position immediately with cursor
                      setInteraction({
                        kind: 'move-text',
                        id: p.id,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        origOffX: p.offsetX,
                        origOffY: p.offsetY,
                      });
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(p.id);
                      setEditingId(p.id);
                    }}
                    title="Drag to move position · Double-click (or click EDIT_TEXT) to type inline"
                    className={`absolute rounded-sm transition-colors ${
                      isSelected
                        ? 'cursor-move border-2 border-[var(--accent-amber)] bg-[var(--accent-amber)]/10 z-10'
                        : showGuides
                          ? 'cursor-pointer border border-dashed border-[var(--accent-emerald)]/70 hover:border-solid hover:border-[var(--accent-emerald-bright)] hover:bg-[var(--accent-emerald)]/10'
                          : 'cursor-pointer border border-transparent hover:border-[var(--accent-emerald)]/60'
                    }`}
                  >
                    {isSelected && (
                      <>
                        {/* Floating Quick Pill right above selected block: Move + Inline Edit */}
                        <div
                          onMouseDown={(e) => e.stopPropagation()}
                          className="absolute -top-6 left-0 flex items-center gap-1 bg-[var(--bg-surface)] border border-[var(--accent-amber)] rounded px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-primary)] whitespace-nowrap shadow z-30"
                        >
                          <Move className="w-2.5 h-2.5 text-[var(--accent-amber)]" />
                          <span>DRAG</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingId(p.id);
                            }}
                            className="ml-1 px-1 rounded bg-[var(--accent-emerald)] text-[#03150d] font-bold cursor-pointer"
                          >
                            TYPE
                          </button>
                        </div>

                        {/* Left & Right Erase-Width Resize Handles */}
                        <div
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            setInteraction({
                              kind: 'resize-left',
                              id: p.id,
                              startClientX: e.clientX,
                              origNx: p.nx,
                              origNw: p.nw,
                            });
                          }}
                          title="Drag left edge to adjust erase width"
                          className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-4 bg-[var(--accent-amber)] rounded-sm cursor-ew-resize"
                        />
                        <div
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            setInteraction({
                              kind: 'resize-right',
                              id: p.id,
                              startClientX: e.clientX,
                              origNx: p.nx,
                              origNw: p.nw,
                            });
                          }}
                          title="Drag right edge to expand/shrink erase width"
                          className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-2.5 h-4 bg-[var(--accent-amber)] rounded-sm cursor-ew-resize"
                        />
                      </>
                    )}
                  </div>
                );
              })}

              {/* Direct On-Image Floating Inline Text Editor */}
              {editingPatch && (
                <input
                  ref={inlineInputRef}
                  type="text"
                  value={editingPatch.text}
                  onChange={(e) => updatePatch(editingPatch.id, { text: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === 'Escape') {
                      e.preventDefault();
                      setEditingId(null);
                    }
                  }}
                  onBlur={() => setEditingId(null)}
                  style={{
                    left: `${Math.max(0, (editingPatch.nx + editingPatch.offsetX / (imgEl.naturalWidth || 1)) * 100)}%`,
                    top: `${Math.max(0, (editingPatch.ny + editingPatch.offsetY / (imgEl.naturalHeight || 1)) * 100)}%`,
                    minWidth: `${Math.max(18, editingPatch.nw * 100)}%`,
                    minHeight: `${editingPatch.nh * 100}%`,
                    fontSize: `${Math.max(11, editingPatch.fontSizePx * canvasScale)}px`,
                    fontFamily: editingPatch.fontFamily,
                    fontWeight: editingPatch.fontWeight,
                    fontStyle: editingPatch.italic ? 'italic' : 'normal',
                    letterSpacing: `${editingPatch.letterSpacingPx * canvasScale}px`,
                    color: editingPatch.textColor,
                    backgroundColor:
                      editingPatch.eraseMethod === 'none'
                        ? 'rgba(7, 10, 14, 0.72)'
                        : editingPatch.bgColor,
                    textAlign: editingPatch.align,
                    lineHeight: 1.15,
                    padding: '1px 3px',
                  }}
                  className="absolute z-20 border-0 outline-2 outline-[var(--accent-amber)] rounded-sm shadow-md"
                />
              )}
            </div>

            <div className="mt-2 font-mono text-[11px] text-[var(--text-muted)] text-center">
              <strong>Click &amp; drag</strong> any text block to move its position with your cursor · <strong>Double-click</strong> (or click <code>TYPE</code>) to edit text directly on the image · Drag side handles to widen/narrow the erase box · Arrow keys nudge 1px.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
