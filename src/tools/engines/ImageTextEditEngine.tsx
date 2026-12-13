import { useCallback, useEffect, useRef, useState } from 'react';
import { createWorker, PSM } from 'tesseract.js';
import { Download, Eye, EyeOff, ScanText, Sparkles, Trash2, Type } from 'lucide-react';
import { DropFileArea } from '../../components/common/DropFileArea';
import { downloadBlob, loadImageFromFile, stripExt } from '../../utils/download';

type EraseMethod = 'inpaint' | 'solid' | 'blur' | 'none';
type TextAlignMode = 'left' | 'center' | 'right';

interface TextPatch {
  id: string;
  // Normalized 0..1 coordinates relative to canvas dimensions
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

function sampleRegionColors(
  imgEl: HTMLImageElement,
  nx: number,
  ny: number,
  nw: number,
  nh: number
): { bgColor: string; textColor: string } {
  const c = document.createElement('canvas');
  c.width = imgEl.naturalWidth;
  c.height = imgEl.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(imgEl, 0, 0);

  const bx = Math.max(0, Math.floor(nx * c.width));
  const by = Math.max(0, Math.floor(ny * c.height));
  const bw = Math.max(4, Math.min(c.width - bx, Math.ceil(nw * c.width)));
  const bh = Math.max(4, Math.min(c.height - by, Math.ceil(nh * c.height)));

  // Sample border ring outside box for background color
  const sx = Math.max(0, bx - 3);
  const sy = Math.max(0, by - 3);
  const sw = Math.min(c.width - sx, bw + 6);
  const sh = Math.min(c.height - sy, bh + 6);
  const ring = ctx.getImageData(sx, sy, sw, sh).data;

  let br = 0;
  let bg = 0;
  let bb = 0;
  let bc = 0;
  for (let y = 0; y < sh; y += 1) {
    for (let x = 0; x < sw; x += 1) {
      if (y > 2 && y < sh - 3 && x > 2 && x < sw - 3) continue;
      const i = (y * sw + x) * 4;
      br += ring[i];
      bg += ring[i + 1];
      bb += ring[i + 2];
      bc += 1;
    }
  }
  const avgBr = bc ? br / bc : 255;
  const avgBg = bc ? bg / bc : 255;
  const avgBb = bc ? bb / bc : 255;

  // Find pixels inside the box with highest contrast from sampled background
  const inner = ctx.getImageData(bx, by, bw, bh).data;
  const candidates: Array<{ dist: number; r: number; g: number; b: number }> = [];
  for (let i = 0; i < inner.length; i += 4) {
    const dist = Math.hypot(inner[i] - avgBr, inner[i + 1] - avgBg, inner[i + 2] - avgBb);
    if (dist > 35) {
      candidates.push({ dist, r: inner[i], g: inner[i + 1], b: inner[i + 2] });
    }
  }
  candidates.sort((a, b) => b.dist - a.dist);
  const top = candidates.slice(0, Math.max(1, Math.floor(candidates.length * 0.25)));
  const avgTr = top.length ? top.reduce((s, p) => s + p.r, 0) / top.length : avgBr > 128 ? 15 : 240;
  const avgTg = top.length ? top.reduce((s, p) => s + p.g, 0) / top.length : avgBg > 128 ? 23 : 245;
  const avgTb = top.length ? top.reduce((s, p) => s + p.b, 0) / top.length : avgBb > 128 ? 42 : 250;

  return {
    bgColor: rgbToHex(avgBr, avgBg, avgBb),
    textColor: rgbToHex(avgTr, avgTg, avgTb),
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
  const rx = Math.max(1, Math.floor(x));
  const ry = Math.max(1, Math.floor(y));
  const rw = Math.max(2, Math.min(cw - rx - 1, Math.ceil(w)));
  const rh = Math.max(2, Math.min(ch - ry - 1, Math.ceil(h)));

  const topRow = ctx.getImageData(rx, Math.max(0, ry - 2), rw, 1).data;
  const botRow = ctx.getImageData(rx, Math.min(ch - 1, ry + rh + 1), rw, 1).data;
  const leftCol = ctx.getImageData(Math.max(0, rx - 2), ry, 1, rh).data;
  const rightCol = ctx.getImageData(Math.min(cw - 1, rx + rw + 1), ry, 1, rh).data;

  const patch = ctx.createImageData(rw, rh);
  const d = patch.data;

  for (let py = 0; py < rh; py += 1) {
    const ty = py / Math.max(1, rh - 1);
    const li = py * 4;
    for (let px = 0; px < rw; px += 1) {
      const tx = px / Math.max(1, rw - 1);
      const ti = px * 4;

      // Vertical & horizontal smooth perimeter blend
      const vr = topRow[ti] * (1 - ty) + botRow[ti] * ty;
      const vg = topRow[ti + 1] * (1 - ty) + botRow[ti + 1] * ty;
      const vb = topRow[ti + 2] * (1 - ty) + botRow[ti + 2] * ty;

      const hr = leftCol[li] * (1 - tx) + rightCol[li] * tx;
      const hg = leftCol[li + 1] * (1 - tx) + rightCol[li + 1] * tx;
      const hb = leftCol[li + 2] * (1 - tx) + rightCol[li + 2] * tx;

      // Weight edges proportionally closer to whichever border is nearest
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

export function ImageTextEditEngine() {
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('image.png');
  const [patches, setPatches] = useState<TextPatch[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showGuides, setShowGuides] = useState(true);
  const [dragRect, setDragRect] = useState<{ sx: number; sy: number; cx: number; cy: number } | null>(null);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [exportFmt, setExportFmt] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const selectedPatch = patches.find((p) => p.id === selectedId) ?? null;

  const updateSelected = (partial: Partial<TextPatch>) => {
    if (!selectedId) return;
    setPatches((prev) => prev.map((p) => (p.id === selectedId ? { ...p, ...partial } : p)));
  };

  const handleFiles = useCallback(async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const loaded = await loadImageFromFile(f);
    setFileName(f.name);
    setImgEl(loaded);
    setPatches([]);
    setSelectedId(null);
    setOcrStatus('');
  }, []);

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

    // Card surface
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
    const file = new File([blob], 'sample-invoice-text.png', { type: 'image/png' });
    await handleFiles([file]);
  };

  const runOcrDetect = async () => {
    if (!imgEl) return;
    setOcrBusy(true);
    setOcrStatus('Initializing local Tesseract OCR engine...');
    try {
      const c = document.createElement('canvas');
      c.width = imgEl.naturalWidth;
      c.height = imgEl.naturalHeight;
      c.getContext('2d')!.drawImage(imgEl, 0, 0);

      const worker = await createWorker('eng', 1, {
        logger: (m) => {
          if (m.status) {
            const pct = typeof m.progress === 'number' ? ` ${Math.round(m.progress * 100)}%` : '';
            setOcrStatus(`OCR: ${m.status}${pct}`);
          }
        },
      });
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
      const res = await worker.recognize(c, {}, { blocks: true, text: true });
      await worker.terminate();

      const detected: TextPatch[] = [];
      for (const block of res.data.blocks ?? []) {
        for (const para of block.paragraphs ?? []) {
          for (const line of para.lines ?? []) {
            const text = line.text.trim();
            if (!text) continue;
            const { x0, y0, x1, y1 } = line.bbox;
            const nx = Math.max(0, (x0 - 4) / c.width);
            const ny = Math.max(0, (y0 - 3) / c.height);
            const nw = Math.min(1 - nx, (x1 - x0 + 8) / c.width);
            const nh = Math.min(1 - ny, (y1 - y0 + 6) / c.height);
            const { bgColor, textColor } = sampleRegionColors(imgEl, nx, ny, nw, nh);
            detected.push({
              id: crypto.randomUUID(),
              nx,
              ny,
              nw,
              nh,
              originalText: text,
              text,
              fontSizePx: Math.max(12, Math.round((y1 - y0) * 1.24)),
              fontFamily: 'Arial, sans-serif',
              bold: true,
              italic: false,
              align: 'left',
              textColor,
              eraseMethod: 'inpaint',
              bgColor,
              paddingPx: 6,
              offsetX: 0,
              offsetY: 0,
            });
          }
        }
      }

      if (detected.length === 0) {
        setOcrStatus('No text detected automatically — drag directly over any text on the image to edit it.');
      } else {
        setPatches(detected);
        setSelectedId(detected[0].id);
        setOcrStatus(`Detected ${detected.length} text line(s). Click any box or row to edit.`);
      }
    } catch (err) {
      setOcrStatus(
        `OCR unavailable (${err instanceof Error ? err.message : 'offline'}). Drag directly on the canvas to select & edit any text.`
      );
    } finally {
      setOcrBusy(false);
    }
  };

  // Render image + inpainted text patches onto canvas
  const renderComposition = useCallback(
    (includeGuides: boolean) => {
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

        // Only erase original pixels if user actually modified the text (or manually drew a replacement)
        const modified = p.text !== p.originalText || p.originalText === '';
        if (modified) {
          if (p.eraseMethod === 'inpaint') {
            inpaintPatchBilinear(ctx, cw, ch, px, py, pw, ph);
          } else if (p.eraseMethod === 'solid') {
            ctx.fillStyle = p.bgColor;
            ctx.fillRect(px, py, pw, ph);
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

          // Render replacement text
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
          lines.forEach((ln, idx) => {
            ctx.fillText(ln, anchorX, startY + idx * lineHeight);
          });
          ctx.restore();
        }

        if (includeGuides) {
          const isSel = p.id === selectedId;
          ctx.save();
          ctx.strokeStyle = isSel ? '#f59e0b' : '#10b981';
          ctx.lineWidth = Math.max(2, cw / 450);
          ctx.setLineDash(isSel ? [] : [6, 4]);
          ctx.strokeRect(p.nx * cw, p.ny * ch, p.nw * cw, p.nh * ch);
          ctx.restore();
        }
      }

      if (includeGuides && dragRect) {
        ctx.save();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = Math.max(2, cw / 450);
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
    [imgEl, patches, selectedId, dragRect]
  );

  useEffect(() => {
    renderComposition(showGuides);
  }, [renderComposition, showGuides]);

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
    // Render clean without guide rectangles before exporting
    renderComposition(false);
    canvas.toBlob(
      (b) => {
        renderComposition(showGuides);
        if (!b) return;
        const ext = exportFmt === 'image/png' ? 'png' : exportFmt === 'image/jpeg' ? 'jpg' : 'webp';
        downloadBlob(b, `${stripExt(fileName)}-text-edited.${ext}`);
      },
      exportFmt,
      0.94
    );
  };

  return (
    <div className="space-y-4">
      {!imgEl ? (
        <DropFileArea
          accept="image/*"
          label="Drop an image (screenshot, invoice, poster, receipt) to edit text inside it"
          sublabel="Click-and-drag text selection + optional local browser OCR · Smart background inpainting"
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Canvas Viewport */}
          <div className="lg:col-span-8 terminal-panel rounded-lg p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)] font-mono text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={ocrBusy}
                  onClick={() => void runOcrDetect()}
                  className="terminal-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer"
                >
                  <ScanText className="w-3.5 h-3.5" />
                  <span>{ocrBusy ? 'SCANNING_OCR...' : 'AUTO_DETECT_TEXT (OCR)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuides((s) => !s)}
                  className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded cursor-pointer"
                >
                  {showGuides ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{showGuides ? 'GUIDES_ON' : 'GUIDES_OFF'}</span>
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
                  <span>EXPORT</span>
                </button>
              </div>
            </div>

            {ocrStatus && (
              <div className="px-3 py-2 rounded bg-[var(--accent-emerald-dim)] border border-[var(--accent-emerald)] font-mono text-[11px] text-[var(--accent-emerald-bright)]">
                {ocrStatus}
              </div>
            )}

            <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded p-2 flex items-start justify-center overflow-auto max-h-[65vh]">
              <canvas
                ref={canvasRef}
                onMouseDown={(e) => {
                  const pt = toNormPoint(e);
                  // Check if user clicked inside an existing patch box first
                  const hit = patches.find(
                    (p) => pt.nx >= p.nx && pt.nx <= p.nx + p.nw && pt.ny >= p.ny && pt.ny <= p.ny + p.nh
                  );
                  if (hit) {
                    setSelectedId(hit.id);
                    return;
                  }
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
                  if (nw < 0.01 || nh < 0.01) return;

                  const { bgColor, textColor } = sampleRegionColors(imgEl, nx, ny, nw, nh);
                  const newPatch: TextPatch = {
                    id: crypto.randomUUID(),
                    nx,
                    ny,
                    nw,
                    nh,
                    originalText: '',
                    text: 'NEW TEXT',
                    fontSizePx: Math.max(12, Math.round(nh * imgEl.naturalHeight * 1.05)),
                    fontFamily: 'Arial, sans-serif',
                    bold: true,
                    italic: false,
                    align: 'left',
                    textColor,
                    eraseMethod: 'inpaint',
                    bgColor,
                    paddingPx: 6,
                    offsetX: 0,
                    offsetY: 0,
                  };
                  setPatches((prev) => [...prev, newPatch]);
                  setSelectedId(newPatch.id);
                }}
                className="w-auto h-auto max-w-full max-h-[60vh] object-contain cursor-crosshair"
              />
            </div>

            <div className="font-mono text-[11px] text-[var(--text-muted)]">
              TIP: Click <strong className="text-[var(--accent-emerald)]">AUTO_DETECT_TEXT (OCR)</strong> or drag a rectangle directly over any text on the image to erase &amp; replace it.
            </div>
          </div>

          {/* Inspector & Text Patch Editor */}
          <div className="lg:col-span-4 terminal-panel rounded-lg p-4 space-y-4 font-mono text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[var(--accent-emerald)]">
                <Type className="w-4 h-4" />
                <span>TEXT_PATCHES ({patches.length})</span>
              </div>
              {patches.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPatches([]);
                    setSelectedId(null);
                  }}
                  className="text-[11px] text-[var(--accent-danger)] hover:underline cursor-pointer"
                >
                  CLEAR_ALL
                </button>
              )}
            </div>

            {patches.length > 0 && (
              <div className="max-h-36 overflow-auto terminal-scrollbar space-y-1 border border-[var(--border-subtle)] rounded p-1.5 bg-[var(--bg-input)]">
                {patches.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`w-full flex items-center justify-between px-2 py-1 rounded text-left cursor-pointer ${
                      p.id === selectedId
                        ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border border-[var(--accent-emerald)]'
                        : 'hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span className="truncate">#{idx + 1}: {p.text || '(empty)'}</span>
                    {p.originalText && p.text !== p.originalText && (
                      <span className="text-[10px] text-[var(--accent-amber)] shrink-0 ml-1">EDITED</span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {!selectedPatch ? (
              <div className="p-4 rounded bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-muted)] leading-relaxed">
                Select an OCR-detected box or drag a rectangle over any text in the image to customize its replacement text, font, size, color, and background fill.
              </div>
            ) : (
              <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
                <div>
                  <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                    REPLACEMENT_TEXT {selectedPatch.originalText ? `(was "${selectedPatch.originalText}")` : ''}
                  </label>
                  <textarea
                    rows={2}
                    value={selectedPatch.text}
                    onChange={(e) => updateSelected({ text: e.target.value })}
                    className="terminal-input w-full p-2 rounded"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-[var(--text-muted)] mb-1">FONT_FAMILY</label>
                    <select
                      value={selectedPatch.fontFamily}
                      onChange={(e) => updateSelected({ fontFamily: e.target.value })}
                      className="terminal-input w-full px-2 py-1.5 rounded"
                    >
                      <option value="Arial, sans-serif">Arial / Sans</option>
                      <option value="'Space Grotesk', sans-serif">Space Grotesk</option>
                      <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
                      <option value="Georgia, serif">Georgia Serif</option>
                      <option value="'Courier New', monospace">Courier New</option>
                      <option value="Impact, sans-serif">Impact Bold</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-[var(--text-muted)] mb-1">
                      SIZE ({selectedPatch.fontSizePx}px)
                    </label>
                    <input
                      type="number"
                      min={8}
                      max={300}
                      value={selectedPatch.fontSizePx}
                      onChange={(e) => updateSelected({ fontSizePx: Math.max(8, Number(e.target.value)) })}
                      className="terminal-input w-full px-2 py-1.5 rounded"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateSelected({ bold: !selectedPatch.bold })}
                    className={`px-2.5 py-1 rounded border cursor-pointer ${
                      selectedPatch.bold
                        ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                        : 'terminal-btn-secondary'
                    }`}
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelected({ italic: !selectedPatch.italic })}
                    className={`px-2.5 py-1 rounded border italic cursor-pointer ${
                      selectedPatch.italic
                        ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                        : 'terminal-btn-secondary'
                    }`}
                  >
                    I
                  </button>
                  <select
                    value={selectedPatch.align}
                    onChange={(e) => updateSelected({ align: e.target.value as TextAlignMode })}
                    className="terminal-input px-2 py-1 rounded flex-1"
                  >
                    <option value="left">Align Left</option>
                    <option value="center">Align Center</option>
                    <option value="right">Align Right</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-[var(--text-muted)] mb-1">TEXT_COLOR</label>
                    <input
                      type="color"
                      value={selectedPatch.textColor}
                      onChange={(e) => updateSelected({ textColor: e.target.value })}
                      className="w-full h-8 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[var(--text-muted)] mb-1">ERASE_METHOD</label>
                    <select
                      value={selectedPatch.eraseMethod}
                      onChange={(e) => updateSelected({ eraseMethod: e.target.value as EraseMethod })}
                      className="terminal-input w-full px-2 py-1.5 rounded"
                    >
                      <option value="inpaint">Smart Inpaint</option>
                      <option value="solid">Solid Color Fill</option>
                      <option value="blur">Soft Blur</option>
                      <option value="none">No Erase</option>
                    </select>
                  </div>
                </div>

                {selectedPatch.eraseMethod === 'solid' && (
                  <div>
                    <label className="block text-[10px] text-[var(--text-muted)] mb-1">BACKGROUND_PATCH_COLOR</label>
                    <input
                      type="color"
                      value={selectedPatch.bgColor}
                      onChange={(e) => updateSelected({ bgColor: e.target.value })}
                      className="w-full h-8 cursor-pointer"
                    />
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <label>
                    <span className="block text-[10px] text-[var(--text-muted)]">PAD ({selectedPatch.paddingPx}px)</span>
                    <input
                      type="number"
                      min={0}
                      max={40}
                      value={selectedPatch.paddingPx}
                      onChange={(e) => updateSelected({ paddingPx: Number(e.target.value) })}
                      className="terminal-input w-full px-2 py-1 rounded"
                    />
                  </label>
                  <label>
                    <span className="block text-[10px] text-[var(--text-muted)]">NUDGE X</span>
                    <input
                      type="number"
                      value={selectedPatch.offsetX}
                      onChange={(e) => updateSelected({ offsetX: Number(e.target.value) })}
                      className="terminal-input w-full px-2 py-1 rounded"
                    />
                  </label>
                  <label>
                    <span className="block text-[10px] text-[var(--text-muted)]">NUDGE Y</span>
                    <input
                      type="number"
                      value={selectedPatch.offsetY}
                      onChange={(e) => updateSelected({ offsetY: Number(e.target.value) })}
                      className="terminal-input w-full px-2 py-1 rounded"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPatches((prev) => prev.filter((p) => p.id !== selectedPatch.id));
                    setSelectedId(null);
                  }}
                  className="terminal-btn-secondary w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded text-[var(--accent-danger)] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>REMOVE_THIS_PATCH</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
