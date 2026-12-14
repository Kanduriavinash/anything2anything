import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Pipette, Sparkles } from 'lucide-react';
import { DropFileArea } from '../../components/common/DropFileArea';
import { downloadBlob, loadImageFromFile, stripExt } from '../../utils/download';

type CutoutMode = 'remove-white' | 'flood-fill' | 'green-screen' | 'signature';

export function ImageCutoutEngine({ mode }: { mode: string }) {
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('cutout.png');
  const [cutoutMode, setCutoutMode] = useState<CutoutMode>(
    mode === 'signature'
      ? 'signature'
      : mode === 'green-screen'
        ? 'green-screen'
        : mode === 'remove-white'
          ? 'remove-white'
          : 'flood-fill'
  );
  const [tolerance, setTolerance] = useState(mode === 'signature' ? 165 : 42);
  const [feather, setFeather] = useState(14);
  const [keyHex, setKeyHex] = useState(mode === 'green-screen' ? '#00d246' : '#ffffff');
  const [seedPoint, setSeedPoint] = useState<{ x: number; y: number }>({ x: 2, y: 2 });
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (mode === 'signature') {
      setCutoutMode('signature');
      setTolerance(165);
    } else if (mode === 'green-screen') {
      setCutoutMode('green-screen');
      setKeyHex('#00d246');
      setTolerance(65);
    } else if (mode === 'remove-white') {
      setCutoutMode('remove-white');
      setKeyHex('#ffffff');
      setTolerance(40);
    }
  }, [mode]);

  const loadSample = async () => {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 420;
    const ctx = c.getContext('2d')!;
    if (cutoutMode === 'signature') {
      ctx.fillStyle = '#f8f8f5';
      ctx.fillRect(0, 0, 720, 420);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(90, 260);
      ctx.bezierCurveTo(160, 110, 220, 320, 310, 190);
      ctx.bezierCurveTo(370, 110, 420, 290, 580, 205);
      ctx.stroke();
    } else {
      ctx.fillStyle = cutoutMode === 'green-screen' ? '#00d246' : '#ffffff';
      ctx.fillRect(0, 0, 720, 420);
      ctx.fillStyle = '#0b1017';
      ctx.beginPath();
      ctx.roundRect(210, 70, 300, 280, 40);
      ctx.fill();
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 42px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('A2A SUBJECT', 360, 225);
    }
    const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
    const f = new File([blob], cutoutMode === 'signature' ? 'signature-sample.png' : 'subject-sample.png', {
      type: 'image/png',
    });
    const loaded = await loadImageFromFile(f);
    setFileName(f.name);
    setImgEl(loaded);
  };

  const handleFiles = useCallback(async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    try {
      const loaded = await loadImageFromFile(f);
      setFileName(f.name);
      setImgEl(loaded);
      setSeedPoint({ x: 2, y: 2 });
    } catch {
      // ignore unsupported/corrupted file
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgEl) return;
    const scale = Math.min(1, 1600 / Math.max(imgEl.naturalWidth, imgEl.naturalHeight));
    const w = Math.max(1, Math.round(imgEl.naturalWidth * scale));
    const h = Math.max(1, Math.round(imgEl.naturalHeight * scale));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(imgEl, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    const parseHexChan = (slice: string) => {
      const v = parseInt(slice, 16);
      return Number.isNaN(v) ? 255 : v;
    };
    const kr = parseHexChan(keyHex.slice(1, 3));
    const kg = parseHexChan(keyHex.slice(3, 5));
    const kb = parseHexChan(keyHex.slice(5, 7));

    if (cutoutMode === 'signature') {
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (lum >= tolerance) {
          d[i + 3] = 0;
        } else {
          // Darken ink cleanly
          const alpha = Math.min(255, Math.round(((tolerance - lum) / Math.max(1, feather + 25)) * 255));
          d[i] = Math.round(d[i] * 0.4);
          d[i + 1] = Math.round(d[i + 1] * 0.4);
          d[i + 2] = Math.round(d[i + 2] * 0.45);
          d[i + 3] = alpha;
        }
      }
    } else if (cutoutMode === 'remove-white' || cutoutMode === 'green-screen') {
      const targetR = cutoutMode === 'remove-white' ? 255 : kr;
      const targetG = cutoutMode === 'remove-white' ? 255 : kg;
      const targetB = cutoutMode === 'remove-white' ? 255 : kb;
      const maxDist = tolerance * 1.732;
      const softEnd = maxDist + feather * 1.732;

      for (let i = 0; i < d.length; i += 4) {
        const dist = Math.hypot(d[i] - targetR, d[i + 1] - targetG, d[i + 2] - targetB);
        if (dist <= maxDist) {
          d[i + 3] = 0;
        } else if (dist < softEnd) {
          d[i + 3] = Math.round(((dist - maxDist) / Math.max(1, softEnd - maxDist)) * d[i + 3]);
        }
      }
    } else {
      // Flood-fill connected edge removal from seedPoint
      const sx = Math.max(0, Math.min(w - 1, Math.round(seedPoint.x)));
      const sy = Math.max(0, Math.min(h - 1, Math.round(seedPoint.y)));
      const sIdx = (sy * w + sx) * 4;
      const sr = d[sIdx];
      const sg = d[sIdx + 1];
      const sb = d[sIdx + 2];
      const maxDist = tolerance * 1.732;

      const visited = new Uint8Array(w * h);
      const stack = new Int32Array(w * h);
      let top = 0;
      stack[top++] = sy * w + sx;
      visited[sy * w + sx] = 1;

      while (top > 0) {
        const pos = stack[--top];
        const px = pos % w;
        const py = (pos - px) / w;
        const pIdx = pos * 4;
        const dist = Math.hypot(d[pIdx] - sr, d[pIdx + 1] - sg, d[pIdx + 2] - sb);
        if (dist <= maxDist) {
          d[pIdx + 3] = 0;
          const neighbors = [
            px > 0 ? pos - 1 : -1,
            px + 1 < w ? pos + 1 : -1,
            py > 0 ? pos - w : -1,
            py + 1 < h ? pos + w : -1,
          ];
          for (const n of neighbors) {
            if (n >= 0 && !visited[n]) {
              visited[n] = 1;
              stack[top++] = n;
            }
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }, [imgEl, cutoutMode, tolerance, feather, keyHex, seedPoint]);

  const exportPng = () => {
    const c = canvasRef.current;
    if (!c) return;
    c.toBlob((b) => b && downloadBlob(b, `${stripExt(fileName)}-transparent.png`), 'image/png');
  };

  return (
    <div className="space-y-4">
      {!imgEl ? (
        <DropFileArea
          accept="image/*"
          label="Drop photo, logo, green-screen frame, or scanned signature"
          onFiles={(f) => void handleFiles(f)}
        >
          <button
            type="button"
            onClick={() => void loadSample()}
            className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            <span>Load sample</span>
          </button>
        </DropFileArea>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 terminal-panel rounded-lg p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)] font-mono text-xs">
              <span className="text-[var(--text-secondary)]">
                {cutoutMode === 'flood-fill'
                  ? 'TIP: Click any background pixel on the canvas to target flood-fill'
                  : `MODE: ${cutoutMode.toUpperCase()}`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImgEl(null)}
                  className="terminal-btn-secondary px-2.5 py-1 rounded text-[11px] cursor-pointer"
                >
                  SWAP_IMAGE
                </button>
                <button
                  type="button"
                  onClick={exportPng}
                  className="terminal-btn-primary inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PNG</span>
                </button>
              </div>
            </div>

            <div
              className="rounded border border-[var(--border-subtle)] p-4 flex items-center justify-center min-h-[340px]"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, #182230 25%, transparent 25%), linear-gradient(-45deg, #182230 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #182230 75%), linear-gradient(-45deg, transparent 75%, #182230 75%)',
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
              }}
            >
              <canvas
                ref={canvasRef}
                onClick={(e) => {
                  const canvas = canvasRef.current;
                  if (!canvas) return;
                  const rect = canvas.getBoundingClientRect();
                  const x = Math.round(((e.clientX - rect.left) / rect.width) * canvas.width);
                  const y = Math.round(((e.clientY - rect.top) / rect.height) * canvas.height);
                  setSeedPoint({ x, y });
                }}
                className="max-w-full max-h-[58vh] object-contain cursor-crosshair"
              />
            </div>
          </div>

          <div className="lg:col-span-4 terminal-panel rounded-lg p-4 space-y-4 font-mono text-xs">
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Removal method</label>
              <select
                value={cutoutMode}
                onChange={(e) => setCutoutMode(e.target.value as CutoutMode)}
                className="terminal-input w-full px-2.5 py-2 rounded"
              >
                <option value="flood-fill">Smart Flood-Fill (Click BG)</option>
                <option value="remove-white">Remove White / Light BG</option>
                <option value="green-screen">Chroma Key (Green / Blue / Custom)</option>
                <option value="signature">Signature Ink Extractor</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                <span>{cutoutMode === 'signature' ? 'INK_THRESHOLD' : 'COLOR_TOLERANCE'}</span>
                <span className="text-[var(--accent-emerald)]">{tolerance}</span>
              </div>
              <input
                type="range"
                min={5}
                max={240}
                value={tolerance}
                onChange={(e) => setTolerance(Number(e.target.value))}
                className="w-full accent-[var(--accent-emerald)]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Edge softness</span>
                <span className="text-[var(--accent-emerald)]">{feather}</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={feather}
                onChange={(e) => setFeather(Number(e.target.value))}
                className="w-full accent-[var(--accent-emerald)]"
              />
            </div>

            {cutoutMode === 'green-screen' && (
              <div>
                <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] mb-1">
                  <Pipette className="w-3.5 h-3.5" />
                  <span>Key color ({keyHex})</span>
                </label>
                <input
                  type="color"
                  value={keyHex}
                  onChange={(e) => setKeyHex(e.target.value)}
                  className="w-full h-9 rounded cursor-pointer"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
