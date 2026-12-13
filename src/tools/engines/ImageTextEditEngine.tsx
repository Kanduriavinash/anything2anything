import { useCallback, useEffect, useRef, useState } from 'react';
import { createWorker, PSM } from 'tesseract.js';
import { Download, Eye, EyeOff, Plus, ScanText, Sparkles, Trash2 } from 'lucide-react';
import { DropFileArea } from '../../components/common/DropFileArea';
import { downloadBlob, loadImageFromFile, stripExt } from '../../utils/download';

type EraseMethod = 'auto' | 'inpaint' | 'solid' | 'blur' | 'none';
type TextAlignMode = 'left' | 'center' | 'right';

interface TextPatch {
  id: string;
  nx: number;
  ny: number;
  nw: number;
  nh: number;
  originalText: string;
  text: string;
  fontSizePx: number;
  fontFamily: string;
  bold: boolean;
  italic: boolean;
  align: TextAlignMode;
  textColor: string;
  eraseMethod: EraseMethod;
  bgColor: string;
  paddingPx: number;
  offsetX: number;
  offsetY: number;
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0')).join('')}`;
}

function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function analyzeRegionStyle(
  imgEl: HTMLImageElement,
  nx: number,
  ny: number,
  nw: number,
  nh: number
): { bgColor: string; textColor: string; isUniformBg: boolean; isBoldLikely: boolean } {
  const c = document.createElement('canvas');
  c.width = imgEl.naturalWidth;
  c.height = imgEl.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(imgEl, 0, 0);

  const bx = Math.max(0, Math.floor(nx * c.width));
  const by = Math.max(0, Math.floor(ny * c.height));
  const bw = Math.max(4, Math.min(c.width - bx, Math.ceil(nw * c.width)));
  const bh = Math.max(4, Math.min(c.height - by, Math.ceil(nh * c.height)));

  // Sample border ring 4..8px outside text box so anti-aliased text never leaks in
  const pad = 6;
  const sx = Math.max(0, bx - pad);
  const sy = Math.max(0, by - pad);
  const sw = Math.min(c.width - sx, bw + pad * 2);
  const sh = Math.min(c.height - sy, bh + pad * 2);
  const ring = ctx.getImageData(sx, sy, sw, sh).data;

  const brList: number[] = [];
  const bgList: number[] = [];
  const bbList: number[] = [];
  for (let y = 0; y < sh; y += 1) {
    for (let x = 0; x < sw; x += 1) {
      if (y >= 3 && y < sh - 3 && x >= 3 && x < sw - 3) continue;
      const i = (y * sw + x) * 4;
      brList.push(ring[i]);
      bgList.push(ring[i + 1]);
      bbList.push(ring[i + 2]);
    }
  }

  const medR = median(brList) || 255;
  const medG = median(bgList) || 255;
  const medB = median(bbList) || 255;

  // Check variance of border ring to decide uniform solid vs gradient/photo inpaint
  let varSum = 0;
  for (let i = 0; i < brList.length; i += 1) {
    varSum += Math.abs(brList[i] - medR) + Math.abs(bgList[i] - medG) + Math.abs(bbList[i] - medB);
  }
  const avgDev = brList.length ? varSum / brList.length : 0;
  const isUniformBg = avgDev < 16;

  // Sample foreground text color inside box (pixels contrasting strongest from median bg)
  const inner = ctx.getImageData(bx, by, bw, bh).data;
  const candidates: Array<{ dist: number; r: number; g: number; b: number }> = [];
  for (let i = 0; i < inner.length; i += 4) {
    const dist = Math.hypot(inner[i] - medR, inner[i + 1] - medG, inner[i + 2] - medB);
    if (dist > 32) {
      candidates.push({ dist, r: inner[i], g: inner[i + 1], b: inner[i + 2] });
    }
  }
  const inkRatio = inner.length > 0 ? candidates.length / (inner.length / 4) : 0.2;
  const isBoldLikely = inkRatio >= 0.23;

  candidates.sort((a, b) => b.dist - a.dist);
  const top = candidates.slice(0, Math.max(1, Math.floor(candidates.length * 0.22)));
  const avgTr = top.length ? top.reduce((s, p) => s + p.r, 0) / top.length : medR > 128 ? 15 : 245;
  const avgTg = top.length ? top.reduce((s, p) => s + p.g, 0) / top.length : medG > 128 ? 23 : 245;
  const avgTb = top.length ? top.reduce((s, p) => s + p.b, 0) / top.length : medB > 128 ? 42 : 245;

  return {
    bgColor: rgbToHex(medR, medG, medB),
    textColor: rgbToHex(avgTr, avgTg, avgTb),
    isUniformBg,
    isBoldLikely,
  };
}

function inpaintPatchBilinear(
  ctx: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const rx = Math.max(2, Math.floor(x));
  const ry = Math.max(2, Math.floor(y));
  const rw = Math.max(2, Math.min(cw - rx - 2, Math.ceil(w)));
  const rh = Math.max(2, Math.min(ch - ry - 2, Math.ceil(h)));

  const topRow = ctx.getImageData(rx, Math.max(0, ry - 3), rw, 1).data;
  const botRow = ctx.getImageData(rx, Math.min(ch - 1, ry + rh + 3), rw, 1).data;
  const leftCol = ctx.getImageData(Math.max(0, rx - 3), ry, 1, rh).data;
  const rightCol = ctx.getImageData(Math.min(cw - 1, rx + rw + 3), ry, 1, rh).data;

  const patch = ctx.createImageData(rw, rh);
  const d = patch.data;

  for (let py = 0; py < rh; py += 1) {
    const ty = py / Math.max(1, rh - 1);
    const li = py * 4;
    for (let px = 0; px < rw; px += 1) {
      const tx = px / Math.max(1, rw - 1);
      const ti = px * 4;
      const vr = topRow[ti] * (1 - ty) + botRow[ti] * ty;
      const vg = topRow[ti + 1] * (1 - ty) + botRow[ti + 1] * ty;
      const vb = topRow[ti + 2] * (1 - ty) + botRow[ti + 2] * ty;
      const hr = leftCol[li] * (1 - tx) + rightCol[li] * tx;
      const hg = leftCol[li + 1] * (1 - tx) + rightCol[li + 1] * tx;
      const hb = leftCol[li + 2] * (1 - tx) + rightCol[li + 2] * tx;
      const wx = 1 - Math.abs(tx - 0.5) * 2;
      const wy = 1 - Math.abs(ty - 0.5) * 2;
      const totalW = Math.max(0.001, wx + wy);
      const oi = (py * rw + px) * 4;
      d[oi] = Math.round((vr * wx + hr * wy) / totalW);
      d[oi + 1] = Math.round((vg * wx + hg * wy) / totalW);
      d[oi + 2] = Math.round((vb * wx + hb * wy) / totalW);
      d[oi + 3] = 255;
    }
  }
  ctx.putImageData(patch, rx, ry);
}

/**
 * Produces a high-contrast black-on-white canvas using max RGB channel difference from local strip background,
 * allowing Tesseract OCR to detect colored text (green/red/blue/light-on-dark) reliably.
 */
function buildContrastEnhancedCanvas(imgEl: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = imgEl.naturalWidth;
  c.height = imgEl.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(imgEl, 0, 0);
  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  const d = imgData.data;

  // Estimate dominant row background from left/right edge samples per horizontal scanline
  for (let y = 0; y < c.height; y += 1) {
    const edgeIdx = (y * c.width + Math.min(4, c.width - 1)) * 4;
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
      // Also check distance against local 16px neighbor or bright white card interior
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const satDiff = Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);
      const isTextPixel = dist > 48 && (lum < 175 || satDiff > 45);
      const v = isTextPixel ? 0 : 255;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return c;
}

export function ImageTextEditEngine() {
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('image.png');
  const [patches, setPatches] = useState<TextPatch[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showGuides, setShowGuides] = useState(true);
  const [dragRect, setDragRect] = useState<{ sx: number; sy: number; cx: number; cy: number } | null>(null);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [exportFmt, setExportFmt] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [canvasScale, setCanvasScale] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);

  const selectedPatch = patches.find((p) => p.id === selectedId) ?? null;
  const editingPatch = patches.find((p) => p.id === editingId) ?? null;

  const updatePatch = (id: string, partial: Partial<TextPatch>) => {
    setPatches((prev) => prev.map((p) => (p.id === id ? { ...p, ...partial } : p)));
  };

  // Focus inline input right when a patch enters inline-edit mode directly on the image
  useEffect(() => {
    if (editingId) {
      setTimeout(() => {
        inlineInputRef.current?.focus();
        inlineInputRef.current?.select();
      }, 10);
    }
  }, [editingId]);

  // Track canvas CSS scale so inline overlay font matches rendered canvas 1:1
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !imgEl) return;
    const updateScale = () => {
      if (c.width > 0 && c.clientWidth > 0) {
        setCanvasScale(c.clientWidth / c.width);
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(c);
    return () => ro.disconnect();
  }, [imgEl]);

  const runOcrOnImage = useCallback(async (targetImg: HTMLImageElement) => {
    setOcrBusy(true);
    setOcrStatus('Scanning image text automatically so you can click directly on any text to edit...');
    try {
      const rawCanvas = document.createElement('canvas');
      rawCanvas.width = targetImg.naturalWidth;
      rawCanvas.height = targetImg.naturalHeight;
      rawCanvas.getContext('2d')!.drawImage(targetImg, 0, 0);

      const enhancedCanvas = buildContrastEnhancedCanvas(targetImg);

      const worker = await createWorker('eng', 1, {
        logger: (m) => {
          if (m.status) {
            const pct = typeof m.progress === 'number' ? ` ${Math.round(m.progress * 100)}%` : '';
            setOcrStatus(`Detecting text: ${m.status}${pct}`);
          }
        },
      });
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });

      // Pass 1: natural RGB; Pass 2: high-contrast channel-separated pass to catch colored text
      const [resRaw, resEnhanced] = await Promise.all([
        worker.recognize(rawCanvas, {}, { blocks: true, text: true }),
        worker.recognize(enhancedCanvas, {}, { blocks: true, text: true }),
      ]);
      await worker.terminate();

      const rawLines: Array<{ text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }> = [];
      for (const res of [resRaw, resEnhanced]) {
        for (const block of res.data.blocks ?? []) {
          for (const para of block.paragraphs ?? []) {
            for (const line of para.lines ?? []) {
              const t = line.text.trim();
              if (t && line.confidence > 25 && line.bbox.x1 - line.bbox.x0 > 6 && line.bbox.y1 - line.bbox.y0 > 6) {
                rawLines.push({ text: t, bbox: line.bbox });
              }
            }
          }
        }
      }

      // Deduplicate overlapping lines from both passes (prefer longer/cleaner match)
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
          return inter / Math.max(1, minArea) > 0.4;
        });
        if (!overlaps) merged.push(cand);
      }

      const detected: TextPatch[] = merged.map(({ text, bbox }) => {
        const { x0, y0, x1, y1 } = bbox;
        const nx = Math.max(0, (x0 - 4) / rawCanvas.width);
        const ny = Math.max(0, (y0 - 3) / rawCanvas.height);
        const nw = Math.min(1 - nx, (x1 - x0 + 8) / rawCanvas.width);
        const nh = Math.min(1 - ny, (y1 - y0 + 6) / rawCanvas.height);
        const { bgColor, textColor, isUniformBg, isBoldLikely } = analyzeRegionStyle(targetImg, nx, ny, nw, nh);
        return {
          id: crypto.randomUUID(),
          nx,
          ny,
          nw,
          nh,
          originalText: text,
          text,
          fontSizePx: Math.max(12, Math.round((y1 - y0) * 1.28)),
          fontFamily: 'Arial, sans-serif',
          bold: isBoldLikely,
          italic: false,
          align: 'left',
          textColor,
          eraseMethod: isUniformBg ? 'solid' : 'inpaint',
          bgColor,
          paddingPx: 7,
          offsetX: 0,
          offsetY: 0,
        };
      });

      if (detected.length === 0) {
        setOcrStatus('No text auto-detected. Drag over any text directly on the image to edit it.');
      } else {
        setPatches(detected);
        setOcrStatus(`Ready! Click directly on any highlighted text inside the image below to edit it inline (${detected.length} detected).`);
      }
    } catch (err) {
      setOcrStatus(
        `Auto-OCR unavailable (${err instanceof Error ? err.message : 'offline'}). Drag directly over any text on the image to edit it.`
      );
    } finally {
      setOcrBusy(false);
    }
  }, []);

  const handleFiles = useCallback(
    async (files: File[]) => {
      const f = files[0];
      if (!f) return;
      const loaded = await loadImageFromFile(f);
      setFileName(f.name);
      setImgEl(loaded);
      setPatches([]);
      setSelectedId(null);
      setEditingId(null);
      void runOcrOnImage(loaded);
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

  // Render final image composition onto canvas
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
        const modified = p.text !== p.originalText || p.originalText === '' || isCurrentlyTyping;

        if (modified) {
          if (p.eraseMethod === 'solid' || p.eraseMethod === 'auto') {
            ctx.fillStyle = p.bgColor;
            ctx.fillRect(px, py, pw, ph);
          } else if (p.eraseMethod === 'inpaint') {
            inpaintPatchBilinear(ctx, cw, ch, px, py, pw, ph);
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

          // While user is actively typing in the floating inline input, omit canvas text so there is no double-text ghost
          if (!isCurrentlyTyping) {
            ctx.save();
            ctx.fillStyle = p.textColor;
            ctx.font = `${p.italic ? 'italic ' : ''}${p.bold ? 'bold ' : ''}${p.fontSizePx}px ${p.fontFamily}`;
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

      if (includeGuides && dragRect) {
        ctx.save();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = Math.max(2, cw / 420);
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(
          Math.min(dragRect.sx, dragRect.cx) * cw,
          Math.min(dragRect.sy, dragRect.cy) * ch,
          Math.abs(dragRect.cx - dragRect.sx) * cw,
          Math.abs(dragRect.cy - dragRect.sy) * ch
        );
        ctx.restore();
      }
    },
    [imgEl, patches, dragRect]
  );

  useEffect(() => {
    renderComposition(showGuides, editingId);
  }, [renderComposition, showGuides, editingId]);

  const toNormPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      nx: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      ny: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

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
          label="Drop any image — then click straight on the text inside it to edit directly"
          sublabel="Auto-detects text on load · Click any word/line on the image to type inline · Or drag to add/replace text"
          onFiles={(fs) => void handleFiles(fs)}
        >
          <button
            type="button"
            onClick={() => void loadSampleTextImage()}
            className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            <span>LOAD_SAMPLE_TEXT_IMAGE</span>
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
                <span>{ocrBusy ? 'SCANNING_TEXT...' : 'RESCAN_TEXT_OCR'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowGuides((s) => !s)}
                className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded cursor-pointer"
              >
                {showGuides ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{showGuides ? 'BOXES_VISIBLE' : 'CLEAN_PREVIEW'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = crypto.randomUUID();
                  const patch: TextPatch = {
                    id,
                    nx: 0.3,
                    ny: 0.45,
                    nw: 0.35,
                    nh: 0.1,
                    originalText: '',
                    text: 'NEW TEXT',
                    fontSizePx: Math.max(18, Math.round(imgEl.naturalHeight * 0.06)),
                    fontFamily: 'Arial, sans-serif',
                    bold: true,
                    italic: false,
                    align: 'left',
                    textColor: '#10b981',
                    eraseMethod: 'none',
                    bgColor: '#ffffff',
                    paddingPx: 4,
                    offsetX: 0,
                    offsetY: 0,
                  };
                  setPatches((prev) => [...prev, patch]);
                  setSelectedId(id);
                  setEditingId(id);
                }}
                className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ADD_TEXT</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setImgEl(null)}
                className="terminal-btn-secondary px-2.5 py-1.5 rounded text-[11px] cursor-pointer"
              >
                SWAP_IMAGE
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
                <span>EXPORT_IMAGE</span>
              </button>
            </div>
          </div>

          {/* Slim Inline Style Bar (appears whenever a text box on the image is selected/edited) */}
          {selectedPatch && (
            <div className="terminal-panel rounded-lg px-3 py-2 flex flex-wrap items-center gap-2 font-mono text-xs border border-[var(--accent-emerald)]/50">
              <span className="text-[11px] text-[var(--accent-emerald)]">ACTIVE_TEXT:</span>
              <select
                value={selectedPatch.fontFamily}
                onChange={(e) => updatePatch(selectedPatch.id, { fontFamily: e.target.value })}
                className="terminal-input px-2 py-1 rounded text-[11px]"
              >
                <option value="Arial, sans-serif">Arial / Sans</option>
                <option value="'Space Grotesk', sans-serif">Space Grotesk</option>
                <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
                <option value="Georgia, serif">Georgia Serif</option>
                <option value="'Courier New', monospace">Courier New</option>
                <option value="Impact, sans-serif">Impact Bold</option>
              </select>
              <label className="inline-flex items-center gap-1">
                <span className="text-[10px] text-[var(--text-muted)]">SIZE</span>
                <input
                  type="number"
                  min={8}
                  max={300}
                  value={selectedPatch.fontSizePx}
                  onChange={(e) => updatePatch(selectedPatch.id, { fontSizePx: Math.max(8, Number(e.target.value)) })}
                  className="terminal-input w-16 px-2 py-1 rounded text-[11px]"
                />
              </label>
              <button
                type="button"
                onClick={() => updatePatch(selectedPatch.id, { bold: !selectedPatch.bold })}
                className={`px-2 py-1 rounded border cursor-pointer ${selectedPatch.bold ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]' : 'terminal-btn-secondary'}`}
              >
                B
              </button>
              <button
                type="button"
                onClick={() => updatePatch(selectedPatch.id, { italic: !selectedPatch.italic })}
                className={`px-2 py-1 rounded border italic cursor-pointer ${selectedPatch.italic ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]' : 'terminal-btn-secondary'}`}
              >
                I
              </button>
              <input
                type="color"
                title="Text Color"
                value={selectedPatch.textColor}
                onChange={(e) => updatePatch(selectedPatch.id, { textColor: e.target.value })}
                className="w-7 h-7 rounded cursor-pointer"
              />
              <select
                value={selectedPatch.eraseMethod}
                onChange={(e) => updatePatch(selectedPatch.id, { eraseMethod: e.target.value as EraseMethod })}
                className="terminal-input px-2 py-1 rounded text-[11px]"
              >
                <option value="solid">Clean Solid Erase</option>
                <option value="inpaint">Gradient Perimeter Inpaint</option>
                <option value="blur">Soft Blur</option>
                <option value="none">Overlay Only</option>
              </select>
              <label className="inline-flex items-center gap-1">
                <span className="text-[10px] text-[var(--text-muted)]">X/Y</span>
                <input
                  type="number"
                  value={selectedPatch.offsetX}
                  onChange={(e) => updatePatch(selectedPatch.id, { offsetX: Number(e.target.value) })}
                  className="terminal-input w-12 px-1.5 py-1 rounded text-[11px]"
                />
                <input
                  type="number"
                  value={selectedPatch.offsetY}
                  onChange={(e) => updatePatch(selectedPatch.id, { offsetY: Number(e.target.value) })}
                  className="terminal-input w-12 px-1.5 py-1 rounded text-[11px]"
                />
              </label>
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
                <span>DELETE</span>
              </button>
            </div>
          )}

          {ocrStatus && (
            <div className="px-3 py-2 rounded bg-[var(--accent-emerald-dim)] border border-[var(--accent-emerald)] font-mono text-xs text-[var(--accent-emerald-bright)]">
              {ocrStatus}
            </div>
          )}

          {/* Direct Interactive Image Canvas with Floating Click-to-Type Text Overlays */}
          <div className="terminal-panel rounded-lg p-3 bg-[var(--bg-input)] flex flex-col items-center">
            <div className="relative inline-block max-w-full select-none">
              <canvas
                ref={canvasRef}
                onMouseDown={(e) => {
                  // Clicking blank canvas commits any open inline editor & starts manual drag selection
                  setEditingId(null);
                  setSelectedId(null);
                  const pt = toNormPoint(e);
                  setDragRect({ sx: pt.nx, sy: pt.ny, cx: pt.nx, cy: pt.ny });
                }}
                onMouseMove={(e) => {
                  if (!dragRect) return;
                  const pt = toNormPoint(e);
                  setDragRect({ ...dragRect, cx: pt.nx, cy: pt.ny });
                }}
                onMouseUp={() => {
                  if (!dragRect || !imgEl) return;
                  const nx = Math.min(dragRect.sx, dragRect.cx);
                  const ny = Math.min(dragRect.sy, dragRect.cy);
                  const nw = Math.abs(dragRect.cx - dragRect.sx);
                  const nh = Math.abs(dragRect.cy - dragRect.sy);
                  setDragRect(null);
                  if (nw < 0.012 || nh < 0.012) return;

                  const { bgColor, textColor, isUniformBg, isBoldLikely } = analyzeRegionStyle(imgEl, nx, ny, nw, nh);
                  const newId = crypto.randomUUID();
                  const newPatch: TextPatch = {
                    id: newId,
                    nx,
                    ny,
                    nw,
                    nh,
                    originalText: '',
                    text: 'TYPE TEXT',
                    fontSizePx: Math.max(12, Math.round(nh * imgEl.naturalHeight * 1.05)),
                    fontFamily: 'Arial, sans-serif',
                    bold: isBoldLikely,
                    italic: false,
                    align: 'left',
                    textColor,
                    eraseMethod: isUniformBg ? 'solid' : 'inpaint',
                    bgColor,
                    paddingPx: 7,
                    offsetX: 0,
                    offsetY: 0,
                  };
                  setPatches((prev) => [...prev, newPatch]);
                  setSelectedId(newId);
                  setEditingId(newId);
                }}
                className="block w-auto h-auto max-w-full max-h-[68vh] object-contain cursor-crosshair rounded"
              />

              {/* Direct Clickable Hit-Boxes Right Over Detected/Placed Text on the Image */}
              {patches.map((p) => {
                const isEditing = p.id === editingId;
                const isSelected = p.id === selectedId;
                if (isEditing) return null;
                const ratio = p.originalText ? p.text.length / Math.max(1, p.originalText.length) : 1;
                const hitW = Math.min((1 - p.nx) * 100, Math.max(p.nw * 100, p.nw * 100 * ratio));
                return (
                  <button
                    key={p.id}
                    type="button"
                    title="Click directly to edit this text on the image"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(p.id);
                      setEditingId(p.id);
                    }}
                    style={{
                      left: `${p.nx * 100}%`,
                      top: `${p.ny * 100}%`,
                      width: `${hitW}%`,
                      height: `${p.nh * 100}%`,
                    }}
                    className={`absolute cursor-text rounded-sm transition ${
                      showGuides
                        ? isSelected
                          ? 'border-2 border-[var(--accent-amber)] bg-[var(--accent-amber)]/10'
                          : 'border border-dashed border-[var(--accent-emerald)]/70 hover:border-solid hover:border-[var(--accent-emerald-bright)] hover:bg-[var(--accent-emerald)]/10'
                        : 'border border-transparent hover:border-[var(--accent-emerald)]/60'
                    }`}
                  />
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
                    left: `${editingPatch.nx * 100}%`,
                    top: `${editingPatch.ny * 100}%`,
                    minWidth: `${Math.max(18, editingPatch.nw * 100)}%`,
                    minHeight: `${editingPatch.nh * 100}%`,
                    fontSize: `${Math.max(12, editingPatch.fontSizePx * canvasScale)}px`,
                    fontFamily: editingPatch.fontFamily,
                    fontWeight: editingPatch.bold ? 700 : 400,
                    fontStyle: editingPatch.italic ? 'italic' : 'normal',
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

            <div className="mt-2 font-mono text-[11px] text-[var(--text-muted)]">
              Click any text directly inside the image to edit it inline (press <kbd className="px-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">Enter</kbd> when done), or drag across any missed text area to edit it.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
