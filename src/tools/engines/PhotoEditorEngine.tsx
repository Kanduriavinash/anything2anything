import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FlipHorizontal, FlipVertical, RotateCcw, RotateCw, Sparkles, Undo2 } from 'lucide-react';
import { DropFileArea } from '../../components/common/DropFileArea';
import { downloadBlob, loadImageFromFile, stripExt } from '../../utils/download';

type PixelEffect =
  | 'none'
  | 'invert'
  | 'duotone'
  | 'posterize'
  | 'threshold'
  | 'emboss'
  | 'edge'
  | 'sketch'
  | 'halftone'
  | 'pixel-art'
  | 'colorize'
  | 'solarize'
  | 'sharpen'
  | 'protanopia'
  | 'deuteranopia'
  | 'tritanopia';

interface RedactBox {
  nx: number;
  ny: number;
  nw: number;
  nh: number;
  kind: 'solid' | 'pixelate';
}

function defaultEffectForMode(mode: string): PixelEffect {
  switch (mode) {
    case 'invert':
    case 'duotone':
    case 'posterize':
    case 'threshold':
    case 'emboss':
    case 'edge':
    case 'sketch':
    case 'halftone':
    case 'pixel-art':
    case 'colorize':
    case 'solarize':
    case 'sharpen':
      return mode;
    case 'color-blindness':
      return 'protanopia';
    default:
      return 'none';
  }
}

export function PhotoEditorEngine({ mode }: { mode: string }) {
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('photo.png');
  const [tab, setTab] = useState<'adjust' | 'effects' | 'overlay' | 'redact'>(
    mode === 'watermark' || mode === 'caption' || mode === 'meme'
      ? 'overlay'
      : mode === 'redact' || mode === 'pixelate'
        ? 'redact'
        : defaultEffectForMode(mode) !== 'none'
          ? 'effects'
          : 'adjust'
  );

  // Adjustments
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [hue, setHue] = useState(0);
  const [blur, setBlur] = useState(mode === 'blur' ? 4 : 0);
  const [sepia, setSepia] = useState(mode === 'sepia' ? 100 : 0);
  const [grayscale, setGrayscale] = useState(mode === 'grayscale' ? 100 : 0);
  const [gamma, setGamma] = useState(mode === 'gamma' ? 120 : 100);
  const [vignette, setVignette] = useState(mode === 'vignette' ? 55 : 0);
  const [grain, setGrain] = useState(mode === 'grain' ? 28 : 0);
  const [rotate, setRotate] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  // Pixel Effects
  const [effect, setEffect] = useState<PixelEffect>(() => defaultEffectForMode(mode));
  const [duoDark, setDuoDark] = useState('#06120e');
  const [duoLight, setDuoLight] = useState('#10b981');
  const [effectStrength, setEffectStrength] = useState(6);

  // Overlay / Meme / Watermark
  const [topText, setTopText] = useState(mode === 'meme' ? 'TOP TEXT' : '');
  const [bottomText, setBottomText] = useState(mode === 'meme' || mode === 'caption' ? 'A2A LOCAL ENGINE' : '');
  const [watermarkText, setWatermarkText] = useState(mode === 'watermark' ? 'CONFIDENTIAL // LOCAL' : '');
  const [overlayColor, setOverlayColor] = useState('#ffffff');
  const [overlayOpacity, setOverlayOpacity] = useState(mode === 'watermark' ? 35 : 95);
  const [fontSizePct, setFontSizePct] = useState(6);

  // Redact boxes
  const [redactKind, setRedactKind] = useState<'solid' | 'pixelate'>(mode === 'pixelate' ? 'pixelate' : 'solid');
  const [boxes, setBoxes] = useState<RedactBox[]>([]);
  const [dragBox, setDragBox] = useState<{ sx: number; sy: number; cx: number; cy: number } | null>(null);

  const [exportFmt, setExportFmt] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const resetAll = () => {
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setHue(0);
    setBlur(0);
    setSepia(0);
    setGrayscale(0);
    setGamma(100);
    setVignette(0);
    setGrain(0);
    setRotate(0);
    setFlipH(false);
    setFlipV(false);
    setEffect('none');
    setTopText('');
    setBottomText('');
    setWatermarkText('');
    setOverlayOpacity(1);
    setBoxes([]);
  };

  useEffect(() => {
    if (!dragBox) return;
    const onWinUp = () => {
      const nx = Math.min(dragBox.sx, dragBox.cx);
      const ny = Math.min(dragBox.sy, dragBox.cy);
      const nw = Math.abs(dragBox.cx - dragBox.sx);
      const nh = Math.abs(dragBox.cy - dragBox.sy);
      if (nw > 0.01 && nh > 0.01) {
        setBoxes((prev) => [...prev, { nx, ny, nw, nh, kind: redactKind }]);
      }
      setDragBox(null);
    };
    window.addEventListener('mouseup', onWinUp);
    return () => window.removeEventListener('mouseup', onWinUp);
  }, [dragBox, redactKind]);

  const loadSample = useCallback(async () => {
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 640;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 960, 640);
    g.addColorStop(0, '#0b192c');
    g.addColorStop(0.5, '#0f766e');
    g.addColorStop(1, '#f59e0b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 640);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(300, 260, 140, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#070a0e';
    ctx.fillRect(460, 140, 380, 340);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 4;
    ctx.strokeRect(460, 140, 380, 340);
    ctx.fillStyle = '#e6edf3';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('SAMPLE_FRAME', 515, 295);
    ctx.font = '18px monospace';
    ctx.fillStyle = '#34d399';
    ctx.fillText('960x640 · 100% LOCAL', 535, 340);
    const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
    const f = new File([blob], 'sample-photo.png', { type: 'image/png' });
    const loaded = await loadImageFromFile(f);
    setFileName(f.name);
    setImgEl(loaded);
  }, []);

  const handleFiles = useCallback(async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const loaded = await loadImageFromFile(f);
    setFileName(f.name);
    setImgEl(loaded);
    setBoxes([]);
  }, []);

  // Render pipeline
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgEl) return;

    const rot90 = rotate === 90 || rotate === 270;
    const w = rot90 ? imgEl.naturalHeight : imgEl.naturalWidth;
    const h = rot90 ? imgEl.naturalWidth : imgEl.naturalHeight;
    // Cap preview/working canvas neatly while staying sharp
    const scale = Math.min(1, 2048 / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * scale));
    const ch = Math.max(1, Math.round(h * scale));
    canvas.width = cw;
    canvas.height = ch;

    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.save();
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) hue-rotate(${hue}deg) blur(${blur}px) sepia(${sepia}%) grayscale(${grayscale}%)`;
    ctx.translate(cw / 2, ch / 2);
    ctx.rotate((rotate * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    const dw = rot90 ? ch : cw;
    const dh = rot90 ? cw : ch;
    ctx.drawImage(imgEl, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
    ctx.filter = 'none';

    // Pixel manipulation passes (gamma, grain, convolution/effects)
    const needsPixelPass = gamma !== 100 || grain > 0 || effect !== 'none' || boxes.length > 0;
    if (needsPixelPass) {
      const imgData = ctx.getImageData(0, 0, cw, ch);
      const data = imgData.data;

      if (gamma !== 100) {
        const gInv = 100 / Math.max(10, gamma);
        for (let i = 0; i < data.length; i += 4) {
          data[i] = Math.round(255 * Math.pow(data[i] / 255, gInv));
          data[i + 1] = Math.round(255 * Math.pow(data[i + 1] / 255, gInv));
          data[i + 2] = Math.round(255 * Math.pow(data[i + 2] / 255, gInv));
        }
      }

      if (effect === 'invert') {
        for (let i = 0; i < data.length; i += 4) {
          data[i] = 255 - data[i];
          data[i + 1] = 255 - data[i + 1];
          data[i + 2] = 255 - data[i + 2];
        }
      } else if (effect === 'posterize') {
        const levels = Math.max(2, effectStrength);
        const step = 255 / (levels - 1);
        for (let i = 0; i < data.length; i += 4) {
          data[i] = Math.round(Math.round((data[i] / 255) * (levels - 1)) * step);
          data[i + 1] = Math.round(Math.round((data[i + 1] / 255) * (levels - 1)) * step);
          data[i + 2] = Math.round(Math.round((data[i + 2] / 255) * (levels - 1)) * step);
        }
      } else if (effect === 'threshold') {
        const th = effectStrength * 25;
        for (let i = 0; i < data.length; i += 4) {
          const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          const v = lum >= th ? 255 : 0;
          data[i] = v;
          data[i + 1] = v;
          data[i + 2] = v;
        }
      } else if (effect === 'solarize') {
        const th = effectStrength * 20;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] > th) data[i] = 255 - data[i];
          if (data[i + 1] > th) data[i + 1] = 255 - data[i + 1];
          if (data[i + 2] > th) data[i + 2] = 255 - data[i + 2];
        }
      } else if (effect === 'duotone' || effect === 'colorize') {
        const hexToRgb = (hex: string) => [
          parseInt(hex.slice(1, 3), 16) || 0,
          parseInt(hex.slice(3, 5), 16) || 0,
          parseInt(hex.slice(5, 7), 16) || 0,
        ];
        const [r1, g1, b1] = hexToRgb(duoDark);
        const [r2, g2, b2] = hexToRgb(duoLight);
        for (let i = 0; i < data.length; i += 4) {
          const t = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
          if (effect === 'duotone') {
            data[i] = r1 + (r2 - r1) * t;
            data[i + 1] = g1 + (g2 - g1) * t;
            data[i + 2] = b1 + (b2 - b1) * t;
          } else {
            data[i] = data[i] * 0.45 + r2 * t * 0.55;
            data[i + 1] = data[i + 1] * 0.45 + g2 * t * 0.55;
            data[i + 2] = data[i + 2] * 0.45 + b2 * t * 0.55;
          }
        }
      } else if (effect === 'emboss' || effect === 'sharpen' || effect === 'edge' || effect === 'sketch') {
        const src = new Uint8ClampedArray(data);
        const kernel =
          effect === 'emboss'
            ? [-2, -1, 0, -1, 1, 1, 0, 1, 2]
            : effect === 'sharpen'
              ? [0, -1, 0, -1, 5, -1, 0, -1, 0]
              : [-1, -1, -1, -1, 8, -1, -1, -1, -1];
        for (let y = 1; y < ch - 1; y += 1) {
          for (let x = 1; x < cw - 1; x += 1) {
            let r = 0;
            let g = 0;
            let b = 0;
            let ki = 0;
            for (let ky = -1; ky <= 1; ky += 1) {
              for (let kx = -1; kx <= 1; kx += 1) {
                const idx = ((y + ky) * cw + (x + kx)) * 4;
                const wgt = kernel[ki++];
                r += src[idx] * wgt;
                g += src[idx + 1] * wgt;
                b += src[idx + 2] * wgt;
              }
            }
            const outIdx = (y * cw + x) * 4;
            if (effect === 'sketch') {
              const mag = Math.min(255, Math.abs(0.299 * r + 0.587 * g + 0.114 * b));
              const v = 255 - mag;
              data[outIdx] = v;
              data[outIdx + 1] = v;
              data[outIdx + 2] = v;
            } else {
              data[outIdx] = Math.max(0, Math.min(255, r));
              data[outIdx + 1] = Math.max(0, Math.min(255, g));
              data[outIdx + 2] = Math.max(0, Math.min(255, b));
            }
          }
        }
      } else if (effect === 'pixel-art') {
        const bs = Math.max(4, effectStrength * 2);
        for (let y = 0; y < ch; y += bs) {
          for (let x = 0; x < cw; x += bs) {
            const idx = (y * cw + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            for (let dy = 0; dy < bs && y + dy < ch; dy += 1) {
              for (let dx = 0; dx < bs && x + dx < cw; dx += 1) {
                const oi = ((y + dy) * cw + (x + dx)) * 4;
                data[oi] = r;
                data[oi + 1] = g;
                data[oi + 2] = b;
              }
            }
          }
        }
      } else if (effect === 'halftone') {
        const step = Math.max(5, effectStrength + 2);
        const src = new Uint8ClampedArray(data);
        data.fill(245);
        for (let y = 0; y < ch; y += step) {
          for (let x = 0; x < cw; x += step) {
            const idx = (y * cw + x) * 4;
            const lum = (0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2]) / 255;
            const radius = ((1 - lum) * step) / 1.8;
            const cx = x + step / 2;
            const cy = y + step / 2;
            for (let dy = 0; dy < step && y + dy < ch; dy += 1) {
              for (let dx = 0; dx < step && x + dx < cw; dx += 1) {
                const dist = Math.hypot(x + dx - cx, y + dy - cy);
                const oi = ((y + dy) * cw + (x + dx)) * 4;
                if (dist <= radius) {
                  data[oi] = 15;
                  data[oi + 1] = 20;
                  data[oi + 2] = 25;
                }
                data[oi + 3] = 255;
              }
            }
          }
        }
      } else if (effect === 'protanopia' || effect === 'deuteranopia' || effect === 'tritanopia') {
        const m =
          effect === 'protanopia'
            ? [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758]
            : effect === 'deuteranopia'
              ? [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7]
              : [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525];
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          data[i] = r * m[0] + g * m[1] + b * m[2];
          data[i + 1] = r * m[3] + g * m[4] + b * m[5];
          data[i + 2] = r * m[6] + g * m[7] + b * m[8];
        }
      }

      if (grain > 0) {
        const amp = grain * 1.4;
        for (let i = 0; i < data.length; i += 4) {
          const n = (Math.random() - 0.5) * amp;
          data[i] = Math.max(0, Math.min(255, data[i] + n));
          data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
          data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
        }
      }

      // Apply pixelation boxes directly on ImageData
      for (const b of boxes) {
        const bx = Math.round(b.nx * cw);
        const by = Math.round(b.ny * ch);
        const bw = Math.max(1, Math.round(b.nw * cw));
        const bh = Math.max(1, Math.round(b.nh * ch));
        if (b.kind === 'solid') {
          for (let py = by; py < by + bh && py < ch; py += 1) {
            for (let px = bx; px < bx + bw && px < cw; px += 1) {
              const idx = (py * cw + px) * 4;
              data[idx] = 0;
              data[idx + 1] = 0;
              data[idx + 2] = 0;
            }
          }
        } else {
          const block = Math.max(8, Math.round(cw / 60));
          for (let py = by; py < by + bh && py < ch; py += block) {
            for (let px = bx; px < bx + bw && px < cw; px += block) {
              const idx = (py * cw + px) * 4;
              const rr = data[idx];
              const gg = data[idx + 1];
              const bb = data[idx + 2];
              for (let dy = 0; dy < block && py + dy < by + bh && py + dy < ch; dy += 1) {
                for (let dx = 0; dx < block && px + dx < bx + bw && px + dx < cw; dx += 1) {
                  const oi = ((py + dy) * cw + (px + dx)) * 4;
                  data[oi] = rr;
                  data[oi + 1] = gg;
                  data[oi + 2] = bb;
                }
              }
            }
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
    }

    // Vignette radial gradient
    if (vignette > 0) {
      const grad = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.25, cw / 2, ch / 2, Math.max(cw, ch) * 0.72);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${vignette / 100})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cw, ch);
    }

    // Text / Meme / Watermark overlays
    const fs = Math.max(16, Math.round((ch * fontSizePct) / 100));
    ctx.textAlign = 'center';
    ctx.globalAlpha = overlayOpacity / 100;
    ctx.font = `900 ${fs}px "Space Grotesk", Impact, sans-serif`;
    ctx.fillStyle = overlayColor;
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(2, Math.round(fs / 10));

    if (topText.trim()) {
      ctx.strokeText(topText.toUpperCase(), cw / 2, fs + 16);
      ctx.fillText(topText.toUpperCase(), cw / 2, fs + 16);
    }
    if (bottomText.trim()) {
      ctx.strokeText(bottomText.toUpperCase(), cw / 2, ch - 20);
      ctx.fillText(bottomText.toUpperCase(), cw / 2, ch - 20);
    }
    if (watermarkText.trim()) {
      ctx.save();
      ctx.font = `700 ${Math.max(14, Math.round(fs * 0.7))}px monospace`;
      ctx.translate(cw / 2, ch / 2);
      ctx.rotate(-Math.PI / 6);
      for (let wy = -ch; wy <= ch; wy += Math.max(110, fs * 3)) {
        for (let wx = -cw; wx <= cw; wx += Math.max(220, watermarkText.length * fs * 0.55)) {
          ctx.fillText(watermarkText, wx, wy);
        }
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // Active drag box guide
    if (dragBox) {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      const x = Math.min(dragBox.sx, dragBox.cx) * cw;
      const y = Math.min(dragBox.sy, dragBox.cy) * ch;
      const rw = Math.abs(dragBox.cx - dragBox.sx) * cw;
      const rh = Math.abs(dragBox.cy - dragBox.sy) * ch;
      ctx.strokeRect(x, y, rw, rh);
      ctx.setLineDash([]);
    }
  }, [
    imgEl, brightness, contrast, saturation, hue, blur, sepia, grayscale, gamma,
    vignette, grain, rotate, flipH, flipV, effect, duoDark, duoLight, effectStrength,
    topText, bottomText, watermarkText, overlayColor, overlayOpacity, fontSizePct, boxes, dragBox,
  ]);

  const toNormPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      nx: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      ny: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(
      (b) => {
        if (!b) return;
        const ext = exportFmt === 'image/png' ? 'png' : exportFmt === 'image/jpeg' ? 'jpg' : 'webp';
        downloadBlob(b, `${stripExt(fileName)}-edited.${ext}`);
      },
      exportFmt,
      0.92
    );
  };

  return (
    <div className="space-y-4">
      {!imgEl ? (
        <DropFileArea
          accept="image/*"
          label="Open or drop an image to launch Photo & Pixel Effects Studio"
          onFiles={(files) => void handleFiles(files)}
        >
          <button
            type="button"
            onClick={() => void loadSample()}
            className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            <span>Try sample photo</span>
          </button>
        </DropFileArea>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Canvas Viewport */}
          <div className="lg:col-span-8 terminal-panel rounded-lg p-3 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRotate((r) => (r + 270) % 360)}
                  className="terminal-btn-secondary p-1.5 rounded cursor-pointer"
                  title="Rotate 90° CCW"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRotate((r) => (r + 90) % 360);
                    setBoxes((prev) => prev.map((b) => ({
                      ...b,
                      nx: 1 - b.ny - b.nh,
                      ny: b.nx,
                      nw: b.nh,
                      nh: b.nw,
                    })));
                  }}
                  className="terminal-btn-secondary p-1.5 rounded cursor-pointer"
                  title="Rotate 90° CW"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlipH((v) => !v);
                    setBoxes((prev) => prev.map((b) => ({ ...b, nx: 1 - b.nx - b.nw })));
                  }}
                  className="terminal-btn-secondary p-1.5 rounded cursor-pointer"
                  title="Flip Horizontal"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlipV((v) => !v);
                    setBoxes((prev) => prev.map((b) => ({ ...b, ny: 1 - b.ny - b.nh })));
                  }}
                  className="terminal-btn-secondary p-1.5 rounded cursor-pointer"
                  title="Flip Vertical"
                >
                  <FlipVertical className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={resetAll}
                  className="terminal-btn-secondary px-2 py-1 rounded font-mono text-[11px] cursor-pointer"
                >
                  RESET
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImgEl(null)}
                  className="terminal-btn-secondary px-2.5 py-1 rounded font-mono text-[11px] cursor-pointer"
                >
                  Change image
                </button>
                <select
                  value={exportFmt}
                  onChange={(e) => setExportFmt(e.target.value as typeof exportFmt)}
                  className="terminal-input px-2 py-1 rounded font-mono text-[11px]"
                >
                  <option value="image/png">PNG</option>
                  <option value="image/jpeg">JPEG</option>
                  <option value="image/webp">WebP</option>
                </select>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="terminal-btn-primary inline-flex items-center gap-1.5 px-3 py-1 rounded font-mono text-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>EXPORT</span>
                </button>
              </div>
            </div>

            <div className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded p-2 flex items-center justify-center min-h-[360px] max-h-[65vh] overflow-hidden">
              <canvas
                ref={canvasRef}
                onMouseDown={(e) => {
                  if (tab !== 'redact') return;
                  const pt = toNormPoint(e);
                  setDragBox({ sx: pt.nx, sy: pt.ny, cx: pt.nx, cy: pt.ny });
                }}
                onMouseMove={(e) => {
                  if (!dragBox) return;
                  const pt = toNormPoint(e);
                  setDragBox({ ...dragBox, cx: pt.nx, cy: pt.ny });
                }}
                className={`max-w-full max-h-[60vh] object-contain ${tab === 'redact' ? 'cursor-crosshair' : ''}`}
              />
            </div>
          </div>

          {/* Control Sidebar Panel */}
          <div className="lg:col-span-4 terminal-panel rounded-lg p-4 space-y-4">
            <div className="grid grid-cols-4 gap-1 p-1 rounded bg-[var(--bg-input)] border border-[var(--border-subtle)] font-mono text-[11px]">
              {(['adjust', 'effects', 'overlay', 'redact'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`py-1.5 rounded uppercase cursor-pointer transition ${
                    tab === t
                      ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border border-[var(--accent-emerald)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {tab === 'adjust' && (
              <div className="space-y-3 font-mono text-xs">
                <div className="flex flex-wrap gap-1.5 pb-2 border-b border-[var(--border-subtle)]">
                  {[
                    { name: 'Vivid', fn: () => { resetAll(); setContrast(118); setSaturation(135); } },
                    { name: 'B&W', fn: () => { resetAll(); setGrayscale(100); setContrast(115); } },
                    { name: 'Warm', fn: () => { resetAll(); setSepia(35); setBrightness(105); } },
                    { name: 'Fade', fn: () => { resetAll(); setContrast(85); setBrightness(108); setSaturation(80); } },
                  ].map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={p.fn}
                      className="terminal-btn-secondary px-2 py-1 rounded text-[11px] cursor-pointer"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
                {(
                  [
                    ['Brightness', brightness, setBrightness, 20, 200, '%'],
                    ['Contrast', contrast, setContrast, 20, 200, '%'],
                    ['Saturation', saturation, setSaturation, 0, 220, '%'],
                    ['Hue Shift', hue, setHue, -180, 180, '°'],
                    ['Blur', blur, setBlur, 0, 16, 'px'],
                    ['Sepia', sepia, setSepia, 0, 100, '%'],
                    ['Grayscale', grayscale, setGrayscale, 0, 100, '%'],
                    ['Gamma', gamma, setGamma, 40, 220, '%'],
                    ['Vignette', vignette, setVignette, 0, 100, '%'],
                    ['Film Grain', grain, setGrain, 0, 80, '%'],
                  ] as Array<[string, number, (n: number) => void, number, number, string]>
                ).map(([label, val, setter, min, max, unit]) => (
                  <div key={label}>
                    <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                      <span>{label}</span>
                      <span className="text-[var(--accent-emerald)]">{val}{unit}</span>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      value={val}
                      onChange={(e) => setter(Number(e.target.value))}
                      className="w-full accent-[var(--accent-emerald)]"
                    />
                  </div>
                ))}
              </div>
            )}

            {tab === 'effects' && (
              <div className="space-y-3 font-mono text-xs">
                <label className="block text-[11px] text-[var(--text-secondary)]">
                  CONVOLUTION / PIXEL FILTER
                </label>
                <select
                  value={effect}
                  onChange={(e) => setEffect(e.target.value as PixelEffect)}
                  className="terminal-input w-full px-2.5 py-2 rounded"
                >
                  <option value="none">None</option>
                  <option value="invert">Invert Negative</option>
                  <option value="duotone">Duotone Dual-Color</option>
                  <option value="colorize">Colorize Wash</option>
                  <option value="posterize">Posterize Levels</option>
                  <option value="threshold">1-Bit Threshold</option>
                  <option value="solarize">Sabattier Solarize</option>
                  <option value="emboss">3×3 Emboss Kernel</option>
                  <option value="sharpen">3×3 Sharpen Kernel</option>
                  <option value="edge">Edge Detection</option>
                  <option value="sketch">Pencil Sketch</option>
                  <option value="halftone">Halftone Dot Screen</option>
                  <option value="pixel-art">Pixel Art Maker</option>
                  <option value="protanopia">Color Blindness: Protanopia</option>
                  <option value="deuteranopia">Color Blindness: Deuteranopia</option>
                  <option value="tritanopia">Color Blindness: Tritanopia</option>
                </select>

                <div>
                  <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                    <span>Strength / block size</span>
                    <span>{effectStrength}</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={14}
                    value={effectStrength}
                    onChange={(e) => setEffectStrength(Number(e.target.value))}
                    className="w-full accent-[var(--accent-emerald)]"
                  />
                </div>

                {(effect === 'duotone' || effect === 'colorize') && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <span className="block text-[10px] text-[var(--text-muted)] mb-1">SHADOWS</span>
                      <input type="color" value={duoDark} onChange={(e) => setDuoDark(e.target.value)} className="w-full h-8 cursor-pointer" />
                    </div>
                    <div>
                      <span className="block text-[10px] text-[var(--text-muted)] mb-1">HIGHLIGHTS</span>
                      <input type="color" value={duoLight} onChange={(e) => setDuoLight(e.target.value)} className="w-full h-8 cursor-pointer" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === 'overlay' && (
              <div className="space-y-3 font-mono text-xs">
                <div>
                  <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Top text</label>
                  <input
                    type="text"
                    value={topText}
                    onChange={(e) => setTopText(e.target.value)}
                    placeholder="Optional top meme text"
                    className="terminal-input w-full px-2.5 py-1.5 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Bottom text</label>
                  <input
                    type="text"
                    value={bottomText}
                    onChange={(e) => setBottomText(e.target.value)}
                    placeholder="Optional bottom caption"
                    className="terminal-input w-full px-2.5 py-1.5 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Tiled watermark</label>
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    placeholder="Diagonal repeated watermark"
                    className="terminal-input w-full px-2.5 py-1.5 rounded"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-[var(--text-muted)]">Text color</label>
                    <input type="color" value={overlayColor} onChange={(e) => setOverlayColor(e.target.value)} className="w-full h-8 cursor-pointer" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[var(--text-muted)]">OPACITY ({overlayOpacity}%)</label>
                    <input type="range" min={10} max={100} value={overlayOpacity} onChange={(e) => setOverlayOpacity(Number(e.target.value))} className="w-full accent-[var(--accent-emerald)]" />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--text-muted)]">Text size ({fontSizePct}%)</label>
                  <input type="range" min={2} max={14} value={fontSizePct} onChange={(e) => setFontSizePct(Number(e.target.value))} className="w-full accent-[var(--accent-emerald)]" />
                </div>
                <div className="pt-2 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]">
                  Want to erase &amp; replace existing text baked into the image?{' '}
                  <Link to="/tools/edit-image-text" className="text-[var(--accent-emerald-bright)] hover:underline">
                    Open Edit Text in Image →
                  </Link>
                </div>
              </div>
            )}

            {tab === 'redact' && (
              <div className="space-y-3 font-mono text-xs">
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  Click and drag directly across the image canvas to draw irreversible redaction or pixelation regions.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRedactKind('solid')}
                    className={`py-2 rounded border cursor-pointer ${
                      redactKind === 'solid'
                        ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                        : 'terminal-btn-secondary'
                    }`}
                  >
                    SOLID_BLACK
                  </button>
                  <button
                    type="button"
                    onClick={() => setRedactKind('pixelate')}
                    className={`py-2 rounded border cursor-pointer ${
                      redactKind === 'pixelate'
                        ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                        : 'terminal-btn-secondary'
                    }`}
                  >
                    PIXELATE_MOSAIC
                  </button>
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={boxes.length === 0}
                    onClick={() => setBoxes((prev) => prev.slice(0, -1))}
                    className="terminal-btn-secondary flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>UNDO ({boxes.length})</span>
                  </button>
                  <button
                    type="button"
                    disabled={boxes.length === 0}
                    onClick={() => setBoxes([])}
                    className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer"
                  >
                    CLEAR
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
