import { useCallback, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Download, FolderArchive, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { DropFileArea } from '../../components/common/DropFileArea';
import { downloadBlob, formatBytes, loadImageFromFile, stripExt } from '../../utils/download';

interface SourceImageItem {
  id: string;
  file: File;
  width: number;
  height: number;
  previewUrl: string;
}

interface ProcessedItem {
  id: string;
  name: string;
  originalSize: number;
  outputSize: number;
  width: number;
  height: number;
  blob: Blob;
  url: string;
}

type OutputFormat = 'image/webp' | 'image/jpeg' | 'image/png';
type AspectPreset = 'original' | '1:1' | '16:9' | '4:3' | '3:2' | '9:16';

function extForMime(mime: OutputFormat): string {
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/jpeg') return 'jpg';
  return 'png';
}

function getDefaultFormat(mode: string): OutputFormat {
  if (mode.endsWith('-png') || mode === 'circle' || mode === 'rounded') return 'image/png';
  if (mode.endsWith('-jpg')) return 'image/jpeg';
  return 'image/webp';
}

export function ImageBatchEngine({ mode }: { mode: string }) {
  const [sources, setSources] = useState<SourceImageItem[]>([]);
  const [results, setResults] = useState<ProcessedItem[]>([]);
  const [format, setFormat] = useState<OutputFormat>(() => getDefaultFormat(mode));
  const [quality, setQuality] = useState(82);
  const [maxWidth, setMaxWidth] = useState<number>(mode === 'resize' ? 1280 : 0);
  const [maxHeight, setMaxHeight] = useState<number>(0);
  const [rotateDeg, setRotateDeg] = useState<number>(mode === 'rotate' ? 90 : 0);
  const [flipH, setFlipH] = useState<boolean>(mode === 'flip');
  const [flipV, setFlipV] = useState<boolean>(false);
  const [aspect, setAspect] = useState<AspectPreset>(mode === 'crop' ? '16:9' : mode === 'circle' ? '1:1' : 'original');
  const [borderPx, setBorderPx] = useState<number>(mode === 'border' ? 24 : 0);
  const [borderColor, setBorderColor] = useState('#10b981');
  const [radiusPx, setRadiusPx] = useState<number>(mode === 'rounded' ? 36 : 0);
  const [circleMask, setCircleMask] = useState<boolean>(mode === 'circle');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFormat(getDefaultFormat(mode));
    if (mode === 'circle') {
      setCircleMask(true);
      setAspect('1:1');
    } else if (mode === 'rounded') {
      setRadiusPx(36);
    } else if (mode === 'border') {
      setBorderPx(24);
    } else if (mode === 'rotate') {
      setRotateDeg(90);
    } else if (mode === 'flip') {
      setFlipH(true);
    }
  }, [mode]);

  const addFiles = useCallback(async (files: File[]) => {
    setError(null);
    const added: SourceImageItem[] = [];
    for (const file of files) {
      try {
        const img = await loadImageFromFile(file);
        added.push({
          id: crypto.randomUUID(),
          file,
          width: img.naturalWidth,
          height: img.naturalHeight,
          previewUrl: URL.createObjectURL(file),
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : `Failed to load ${file.name}`);
      }
    }
    setSources((prev) => [...prev, ...added]);
  }, []);

  const loadSampleImages = async () => {
    const samples: Array<{ name: string; bg1: string; bg2: string; label: string; w: number; h: number }> = [
      { name: 'sample-card.png', bg1: '#061210', bg2: '#10b981', label: 'SAMPLE CARD', w: 1200, h: 800 },
      { name: 'sample-amber-grid.png', bg1: '#140f06', bg2: '#f59e0b', label: 'TELEMETRY SNAPSHOT', w: 960, h: 960 },
    ];
    const generated: File[] = [];
    for (const s of samples) {
      const c = document.createElement('canvas');
      c.width = s.w;
      c.height = s.h;
      const ctx = c.getContext('2d')!;
      const grad = ctx.createLinearGradient(0, 0, s.w, s.h);
      grad.addColorStop(0, s.bg1);
      grad.addColorStop(1, s.bg2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s.w, s.h);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      for (let x = 0; x < s.w; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, s.h);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 48px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(s.label, s.w / 2, s.h / 2);
      const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
      generated.push(new File([blob], s.name, { type: 'image/png' }));
    }
    await addFiles(generated);
  };

  const runBatch = useCallback(async () => {
    if (sources.length === 0) return;
    const seq = ++batchSeqRef.current;
    setProcessing(true);
    setError(null);
    try {
      const nextResults: ProcessedItem[] = [];
      for (const item of sources) {
        const img = await loadImageFromFile(item.file);
        // 1. Center crop source coords
        let sx = 0;
        let sy = 0;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;

        if (aspect !== 'original') {
          const [rw, rh] = aspect.split(':').map(Number);
          const targetRatio = rw / rh;
          const srcRatio = sw / sh;
          if (srcRatio > targetRatio) {
            const newSw = Math.round(sh * targetRatio);
            sx = Math.round((sw - newSw) / 2);
            sw = newSw;
          } else {
            const newSh = Math.round(sw / targetRatio);
            sy = Math.round((sh - newSh) / 2);
            sh = newSh;
          }
        }

        // 2. Compute resized target dimensions before rotation
        let dw = sw;
        let dh = sh;
        if (maxWidth > 0 && maxHeight > 0) {
          const ratio = Math.min(1, maxWidth / dw, maxHeight / dh);
          dw = Math.max(1, Math.round(dw * ratio));
          dh = Math.max(1, Math.round(dh * ratio));
        } else if (maxWidth > 0 && dw > maxWidth) {
          dh = Math.max(1, Math.round((dh * maxWidth) / dw));
          dw = maxWidth;
        } else if (maxHeight > 0 && dh > maxHeight) {
          dw = Math.max(1, Math.round((dw * maxHeight) / dh));
          dh = maxHeight;
        }

        const rotated = rotateDeg === 90 || rotateDeg === 270;
        const innerW = rotated ? dh : dw;
        const innerH = rotated ? dw : dh;
        const totalW = innerW + borderPx * 2;
        const totalH = innerH + borderPx * 2;

        const canvas = document.createElement('canvas');
        canvas.width = totalW;
        canvas.height = totalH;
        const ctx = canvas.getContext('2d')!;

        if (format === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, totalW, totalH);
        }

        if (borderPx > 0) {
          ctx.fillStyle = borderColor;
          ctx.fillRect(0, 0, totalW, totalH);
        }

        ctx.save();
        if (circleMask) {
          ctx.clearRect(0, 0, totalW, totalH);
          ctx.beginPath();
          ctx.arc(totalW / 2, totalH / 2, Math.min(totalW, totalH) / 2, 0, Math.PI * 2);
          if (borderPx > 0) {
            ctx.fillStyle = borderColor;
            ctx.fill();
          }
          ctx.clip();
          if (borderPx > 0) {
            ctx.beginPath();
            ctx.arc(totalW / 2, totalH / 2, Math.max(1, Math.min(innerW, innerH) / 2), 0, Math.PI * 2);
            ctx.clip();
          }
        } else if (radiusPx > 0) {
          const r = Math.min(radiusPx, totalW / 2, totalH / 2);
          ctx.beginPath();
          ctx.roundRect(borderPx, borderPx, innerW, innerH, r);
          ctx.clip();
        }

        ctx.translate(totalW / 2, totalH / 2);
        ctx.rotate((rotateDeg * Math.PI) / 180);
        ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        ctx.drawImage(img, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();

        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Canvas encoding failed'))),
            format,
            format === 'image/png' ? undefined : quality / 100
          );
        });

        nextResults.push({
          id: item.id,
          name: `${stripExt(item.file.name)}.${extForMime(format)}`,
          originalSize: item.file.size,
          outputSize: blob.size,
          width: totalW,
          height: totalH,
          blob,
          url: URL.createObjectURL(blob),
        });
      }
      if (seq !== batchSeqRef.current) {
        nextResults.forEach((p) => URL.revokeObjectURL(p.url));
        return;
      }
      setResults((prev) => {
        prev.forEach((p) => URL.revokeObjectURL(p.url));
        return nextResults;
      });
    } catch (err) {
      if (seq === batchSeqRef.current) {
        setError(err instanceof Error ? err.message : 'Batch processing error');
      }
    } finally {
      if (seq === batchSeqRef.current) setProcessing(false);
    }
  }, [sources, aspect, maxWidth, maxHeight, rotateDeg, flipH, flipV, borderPx, borderColor, radiusPx, circleMask, format, quality]);

  useEffect(() => {
    if (sources.length > 0) {
      void runBatch();
    } else {
      batchSeqRef.current += 1;
      setResults((prev) => {
        prev.forEach((p) => URL.revokeObjectURL(p.url));
        return [];
      });
    }
  }, [sources, runBatch]);

  const downloadZip = async () => {
    if (results.length === 0) return;
    const zip = new JSZip();
    const used = new Set<string>();
    results.forEach((r) => {
      let name = r.name;
      let n = 2;
      while (used.has(name)) {
        const dot = r.name.lastIndexOf('.');
        name = dot > 0 ? `${r.name.slice(0, dot)}_${n}${r.name.slice(dot)}` : `${r.name}_${n}`;
        n += 1;
      }
      used.add(name);
      zip.file(name, r.blob);
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, 'a2a-processed-images.zip');
  };

  const totalOrig = results.reduce((acc, r) => acc + r.originalSize, 0);
  const batchSeqRef = useRef(0);
  const resultsRef = useRef<typeof results>([]);
  useEffect(() => {
    resultsRef.current = results;
  }, [results]);
  useEffect(() => {
    return () => {
      resultsRef.current.forEach((p: (typeof results)[number]) => URL.revokeObjectURL(p.url));
    };
  }, []);
  const totalOut = results.reduce((acc, r) => acc + r.outputSize, 0);
  const savedPct = totalOrig > 0 ? Math.round(((totalOrig - totalOut) / totalOrig) * 100) : 0;

  return (
    <div className="space-y-4">
      <DropFileArea
        accept="image/*"
        multiple
        label="Drop PNG, JPEG, WebP, AVIF, BMP, GIF, or SVG image(s)"
        sublabel="Automatic EXIF/GPS metadata removal · Desktop up to ~32 MP · Batch ZIP export"
        onFiles={(files) => void addFiles(files)}
      >
        <button
          type="button"
          onClick={() => void loadSampleImages()}
          className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
          <span>Load samples</span>
        </button>
        {sources.length > 0 && (
          <button
            type="button"
            onClick={() => {
              sources.forEach((s) => URL.revokeObjectURL(s.previewUrl));
              setSources([]);
            }}
            className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer text-[var(--accent-danger)]"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>CLEAR ({sources.length})</span>
          </button>
        )}
      </DropFileArea>

      {error && (
        <div className="p-3 rounded border border-[var(--accent-danger)] bg-[var(--accent-danger)]/10 font-mono text-xs text-[var(--accent-danger)]">
          ERROR: {error}
        </div>
      )}

      {/* Control Matrix */}
      <div className="terminal-panel rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">
            OUTPUT_FORMAT
          </label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as OutputFormat)}
            className="terminal-input w-full px-2.5 py-1.5 rounded font-mono text-xs"
          >
            <option value="image/webp">WebP (Smallest)</option>
            <option value="image/jpeg">JPEG (Universal)</option>
            <option value="image/png">PNG (Lossless / Alpha)</option>
          </select>
        </div>

        <div>
          <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">
            QUALITY: {format === 'image/png' ? 'LOSSLESS' : `${quality}%`}
          </label>
          <input
            type="range"
            min={10}
            max={100}
            value={quality}
            disabled={format === 'image/png'}
            onChange={(e) => setQuality(Number(e.target.value))}
            className="w-full accent-[var(--accent-emerald)]"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">
            MAX_WIDTH (PX, 0 = AUTO)
          </label>
          <input
            type="number"
            min={0}
            max={8192}
            value={maxWidth}
            onChange={(e) => setMaxWidth(Math.max(0, Number(e.target.value)))}
            className="terminal-input w-full px-2.5 py-1.5 rounded font-mono text-xs"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">
            MAX_HEIGHT (PX, 0 = AUTO)
          </label>
          <input
            type="number"
            min={0}
            max={8192}
            value={maxHeight}
            onChange={(e) => setMaxHeight(Math.max(0, Number(e.target.value)))}
            className="terminal-input w-full px-2.5 py-1.5 rounded font-mono text-xs"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">
            ROTATE
          </label>
          <select
            value={rotateDeg}
            onChange={(e) => setRotateDeg(Number(e.target.value))}
            className="terminal-input w-full px-2.5 py-1.5 rounded font-mono text-xs"
          >
            <option value={0}>0° (Original)</option>
            <option value={90}>90° CW</option>
            <option value={180}>180°</option>
            <option value={270}>270° CCW</option>
          </select>
        </div>

        <div>
          <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">
            CENTER_CROP_ASPECT
          </label>
          <select
            value={aspect}
            onChange={(e) => setAspect(e.target.value as AspectPreset)}
            className="terminal-input w-full px-2.5 py-1.5 rounded font-mono text-xs"
          >
            <option value="original">Original Aspect</option>
            <option value="1:1">1:1 Square</option>
            <option value="16:9">16:9 Widescreen</option>
            <option value="4:3">4:3 Standard</option>
            <option value="3:2">3:2 Photo</option>
            <option value="9:16">9:16 Story</option>
          </select>
        </div>

        <div>
          <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">
            ROUNDED_CORNERS ({radiusPx}px) / CIRCLE
          </label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={200}
              value={radiusPx}
              disabled={circleMask}
              onChange={(e) => setRadiusPx(Number(e.target.value))}
              className="flex-1 accent-[var(--accent-emerald)]"
            />
            <label className="inline-flex items-center gap-1 font-mono text-[11px] shrink-0 cursor-pointer">
              <input
                type="checkbox"
                checked={circleMask}
                onChange={(e) => setCircleMask(e.target.checked)}
              />
              <span>CIRCLE</span>
            </label>
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">
            BORDER ({borderPx}px) &amp; FLIP
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={200}
              value={borderPx}
              onChange={(e) => setBorderPx(Math.max(0, Number(e.target.value)))}
              className="terminal-input w-16 px-2 py-1 rounded font-mono text-xs"
            />
            <input
              type="color"
              value={borderColor}
              onChange={(e) => setBorderColor(e.target.value)}
              className="w-8 h-7 rounded cursor-pointer bg-transparent"
            />
            <button
              type="button"
              onClick={() => setFlipH((v) => !v)}
              className={`px-2 py-1 rounded font-mono text-[10px] border cursor-pointer ${
                flipH ? 'border-[var(--accent-emerald)] text-[var(--accent-emerald)]' : 'border-[var(--border-subtle)]'
              }`}
            >
              FLIP_H
            </button>
            <button
              type="button"
              onClick={() => setFlipV((v) => !v)}
              className={`px-2 py-1 rounded font-mono text-[10px] border cursor-pointer ${
                flipV ? 'border-[var(--accent-emerald)] text-[var(--accent-emerald)]' : 'border-[var(--border-subtle)]'
              }`}
            >
              FLIP_V
            </button>
          </div>
        </div>
      </div>

      {/* Telemetry Summary & Batch Actions */}
      {results.length > 0 && (
        <div className="terminal-panel rounded-lg p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
            <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
              <span>
                FILES: <strong className="text-[var(--text-primary)]">{results.length}</strong>
              </span>
              <span>
                INPUT: <strong className="text-[var(--text-secondary)]">{formatBytes(totalOrig)}</strong>
              </span>
              <span>
                OUTPUT: <strong className="text-[var(--accent-emerald-bright)]">{formatBytes(totalOut)}</strong>
              </span>
              <span>
                DELTA:{' '}
                <strong className={savedPct >= 0 ? 'text-[var(--accent-emerald)]' : 'text-[var(--accent-amber)]'}>
                  {savedPct >= 0 ? `-${savedPct}% SAVED` : `+${Math.abs(savedPct)}%`}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void runBatch()}
                disabled={processing}
                className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${processing ? 'animate-spin' : ''}`} />
                <span>Run again</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  results.length === 1
                    ? downloadBlob(results[0].blob, results[0].name)
                    : void downloadZip()
                }
                className="terminal-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer"
              >
                {results.length > 1 ? <FolderArchive className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                <span>{results.length > 1 ? 'DOWNLOAD_ALL_ZIP' : 'DOWNLOAD_OUTPUT'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {results.map((r) => {
              const delta = r.originalSize > 0 ? Math.round(((r.originalSize - r.outputSize) / r.originalSize) * 100) : 0;
              return (
                <div
                  key={r.id}
                  className="terminal-elevated rounded-md p-3 flex flex-col justify-between gap-3"
                >
                  <div className="aspect-video rounded bg-[var(--bg-input)] border border-[var(--border-subtle)] overflow-hidden flex items-center justify-center">
                    <img src={r.url} alt={r.name} className="max-h-full max-w-full object-contain" />
                  </div>
                  <div className="space-y-1 font-mono text-[11px]">
                    <div className="text-[var(--text-primary)] truncate font-semibold">{r.name}</div>
                    <div className="text-[var(--text-muted)]">
                      {r.width} × {r.height} px · {formatBytes(r.originalSize)} →{' '}
                      <span className="text-[var(--accent-emerald-bright)]">{formatBytes(r.outputSize)}</span>{' '}
                      ({delta >= 0 ? `-${delta}%` : `+${Math.abs(delta)}%`})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBlob(r.blob, r.name)}
                    className="terminal-btn-secondary w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded font-mono text-xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>DOWNLOAD</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
