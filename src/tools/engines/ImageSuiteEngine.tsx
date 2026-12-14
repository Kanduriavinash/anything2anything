import { useCallback, useEffect, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { applyPalette, GIFEncoder, quantize } from 'gifenc';
import JSZip from 'jszip';
import { GifReader } from 'omggif';
import { Camera, Download, Sparkles } from 'lucide-react';
import { CodeBlock } from '../../components/common/CodeBlock';
import { DropFileArea } from '../../components/common/DropFileArea';
import { copyToClipboard, downloadBlob, downloadBytes, formatBytes, loadImageFromFile, stripExt } from '../../utils/download';

type SuiteTab =
  | 'mockup'
  | 'stitch'
  | 'split'
  | 'compare'
  | 'gif'
  | 'favicon'
  | 'sprite'
  | 'placeholder'
  | 'base64'
  | 'ascii'
  | 'palette'
  | 'exif'
  | 'svg-png'
  | 'bg-gen'
  | 'webcam';

function resolveTab(mode: string): SuiteTab {
  if (mode.startsWith('mockup-')) return 'mockup';
  if (mode === 'stitch-v' || mode === 'stitch-h' || mode === 'combine' || mode === 'contact-sheet') return 'stitch';
  if (mode === 'split') return 'split';
  if (mode === 'compare') return 'compare';
  if (mode === 'gif-maker' || mode === 'gif-frames') return 'gif';
  if (mode === 'favicon' || mode === 'text-favicon' || mode === 'ico' || mode === 'app-icon') return 'favicon';
  if (mode === 'sprite-sheet') return 'sprite';
  if (mode === 'placeholder') return 'placeholder';
  if (mode === 'base64') return 'base64';
  if (mode === 'ascii') return 'ascii';
  if (mode === 'color-extractor' || mode === 'palette') return 'palette';
  if (mode === 'metadata' || mode === 'remove-metadata') return 'exif';
  if (mode === 'svg-png') return 'svg-png';
  if (mode === 'webcam') return 'webcam';
  return 'bg-gen';
}

function buildMultiIco(pngBuffers: Array<{ size: number; bytes: Uint8Array }>): Uint8Array {
  const count = pngBuffers.length;
  const headerSize = 6 + count * 16;
  const totalSize = headerSize + pngBuffers.reduce((s, p) => s + p.bytes.length, 0);
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type 1 = ICO
  view.setUint16(4, count, true);

  let offset = headerSize;
  pngBuffers.forEach((entry, i) => {
    const dir = 6 + i * 16;
    out[dir] = entry.size >= 256 ? 0 : entry.size;
    out[dir + 1] = entry.size >= 256 ? 0 : entry.size;
    out[dir + 2] = 0;
    out[dir + 3] = 0;
    view.setUint16(dir + 4, 1, true);
    view.setUint16(dir + 6, 32, true);
    view.setUint32(dir + 8, entry.bytes.length, true);
    view.setUint32(dir + 12, offset, true);
    out.set(entry.bytes, offset);
    offset += entry.bytes.length;
  });
  return out;
}

function parseExifAsciiStrings(bytes: Uint8Array): string[] {
  // Inspect JPEG APP1/COM or PNG tEXt chunks safely without external deps
  const findings: string[] = [];
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (isJpeg) {
    let pos = 2;
    while (pos + 4 < bytes.length) {
      if (bytes[pos] !== 0xff) break;
      const marker = bytes[pos + 1];
      if (marker === 0xda || marker === 0xd9) break;
      const len = (bytes[pos + 2] << 8) | bytes[pos + 3];
      if (marker === 0xe1) {
        const seg = new TextDecoder('latin1').decode(bytes.slice(pos + 4, pos + 2 + len));
        const readable = seg.replace(/[^\x20-\x7e]+/g, ' | ').trim();
        findings.push(`APP1 EXIF/XMP (${len} bytes): ${readable.slice(0, 500)}`);
      } else if (marker === 0xfe) {
        findings.push(`JPEG Comment: ${new TextDecoder().decode(bytes.slice(pos + 4, pos + 2 + len))}`);
      }
      pos += 2 + Math.max(2, len);
    }
  } else if (isPng) {
    let pos = 8;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    while (pos + 8 < bytes.length) {
      const len = view.getUint32(pos);
      const type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
      if (type === 'tEXt' || type === 'iTXt' || type === 'eXIf' || type === 'pHYs') {
        const chunkText = new TextDecoder('latin1').decode(bytes.slice(pos + 8, pos + 8 + Math.min(len, 400)));
        findings.push(`PNG Chunk [${type}] (${len}B): ${chunkText.replace(/[^\x20-\x7e]+/g, ' ')}`);
      }
      pos += 12 + len;
      if (type === 'IEND') break;
    }
  }
  return findings;
}

export function ImageSuiteEngine({ mode }: { mode: string }) {
  const [tab, setTab] = useState<SuiteTab>(() => resolveTab(mode));
  const [files, setFiles] = useState<File[]>([]);
  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const [statusMsg, setStatusMsg] = useState('');

  // Mockup
  const [mockupType, setMockupType] = useState<'macos' | 'windows' | 'browser' | 'phone' | 'laptop'>(
    mode === 'mockup-windows'
      ? 'windows'
      : mode === 'mockup-browser'
        ? 'browser'
        : mode === 'mockup-phone'
          ? 'phone'
          : mode === 'mockup-laptop'
            ? 'laptop'
            : 'macos'
  );
  const [bgPreset, setBgPreset] = useState('emerald');

  // Stitch / Split / Compare
  const [stitchMode, setStitchMode] = useState<'vertical' | 'horizontal' | 'contact'>(
    mode === 'stitch-h' ? 'horizontal' : mode === 'contact-sheet' ? 'contact' : 'vertical'
  );
  const [splitCols, setSplitCols] = useState(3);
  const [splitRows, setSplitRows] = useState(3);
  const [compareSlider, setCompareSlider] = useState(50);

  // GIF
  const [gifFps, setGifFps] = useState(4);
  const [gifUrl, setGifUrl] = useState<string | null>(null);
  const [extractedFrames, setExtractedFrames] = useState<Array<{ url: string; blob: Blob; idx: number }>>([]);

  // Favicon
  const [favText, setFavText] = useState('A2');
  const [favBg, setFavBg] = useState('#070a0e');
  const [favFg, setFavFg] = useState('#10b981');

  // Placeholder / BG Gen
  const [phW, setPhW] = useState(800);
  const [phH, setPhH] = useState(450);
  const [phLabel, setPhLabel] = useState('800 x 450 // A2A');
  const [bgStyle, setBgStyle] = useState<'mesh' | 'grid' | 'noise' | 'dots'>(
    mode === 'mesh-gradient' ? 'mesh' : mode === 'noise' ? 'noise' : mode === 'pattern' || mode === 'css-pattern' ? 'dots' : 'grid'
  );

  // Text Outputs
  const [base64Out, setBase64Out] = useState('');
  const [asciiOut, setAsciiOut] = useState('');
  const [asciiWidth, setAsciiWidth] = useState(84);
  const [paletteColors, setPaletteColors] = useState<string[]>([]);
  const [exifLines, setExifLines] = useState<string[]>([]);
  const [svgInput, setSvgInput] = useState('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120"><rect width="240" height="120" rx="16" fill="#070a0e"/><text x="120" y="70" fill="#10b981" font-family="monospace" font-size="28" text-anchor="middle">A2A SVG</text></svg>');
  const [svgScale, setSvgScale] = useState(2);
  const [compareUrls, setCompareUrls] = useState<string[]>([]);
  const compareUrlsRef = useRef<string[]>([]);
  const extractedUrlsRef = useRef<string[]>([]);
  const gifUrlRef = useRef<string | null>(null);
  const camPhotoUrlRef = useRef<string | null>(null);
  const camMountedRef = useRef(true);

  // Webcam
  const videoRef = useRef<HTMLVideoElement>(null);
  const [camStream, setCamStream] = useState<MediaStream | null>(null);
  const [camMirror, setCamMirror] = useState(true);
  const [camPhotoUrl, setCamPhotoUrl] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    camMountedRef.current = true;
    return () => {
      camMountedRef.current = false;
      compareUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      extractedUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      if (gifUrlRef.current) URL.revokeObjectURL(gifUrlRef.current);
      if (camPhotoUrlRef.current) URL.revokeObjectURL(camPhotoUrlRef.current);
    };
  }, []);

  useEffect(() => {
    setTab(resolveTab(mode));
  }, [mode]);

  const onLoadFiles = useCallback(async (incoming: File[]) => {
    setFiles(incoming);
    setStatusMsg('');
    extractedUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    extractedUrlsRef.current = [];
    setExtractedFrames([]);
    if (gifUrlRef.current) {
      URL.revokeObjectURL(gifUrlRef.current);
      gifUrlRef.current = null;
    }
    setGifUrl(null);
    compareUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    compareUrlsRef.current = [];
    setCompareUrls([]);

    if (incoming.length > 0 && incoming[0].type === 'image/gif') {
      const buf = new Uint8Array(await incoming[0].arrayBuffer());
      try {
        const reader = new GifReader(buf);
        const frames: Array<{ url: string; blob: Blob; idx: number }> = [];
        const c = document.createElement('canvas');
        c.width = reader.width;
        c.height = reader.height;
        const ctx = c.getContext('2d')!;
        const frameRgba = new Uint8ClampedArray(reader.width * reader.height * 4);
        let prevSnapshot: Uint8ClampedArray | null = null;
        for (let i = 0; i < reader.numFrames(); i += 1) {
          const info = reader.frameInfo(i);
          if (info.disposal === 3) {
            prevSnapshot = new Uint8ClampedArray(frameRgba);
          }
          reader.decodeAndBlitFrameRGBA(i, frameRgba);
          const id = new ImageData(new Uint8ClampedArray(frameRgba), reader.width, reader.height);
          ctx.putImageData(id, 0, 0);
          const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
          const url = URL.createObjectURL(blob);
          frames.push({ idx: i + 1, blob, url });
          if (info.disposal === 2) {
            // Restore frame sub-rect to transparent background
            for (let row = info.y; row < info.y + info.height; row += 1) {
              const start = (row * reader.width + info.x) * 4;
              const end = start + info.width * 4;
              frameRgba.fill(0, start, end);
            }
          } else if (info.disposal === 3 && prevSnapshot) {
            frameRgba.set(prevSnapshot);
          }
        }
        extractedUrlsRef.current = frames.map((fr) => fr.url);
        setExtractedFrames(frames);
      } catch {
        // Not animated or fallback to Image
      }
    }

    const loadedImgs: HTMLImageElement[] = [];
    const nextCompareUrls: string[] = [];
    for (const f of incoming) {
      try {
        loadedImgs.push(await loadImageFromFile(f));
        nextCompareUrls.push(URL.createObjectURL(f));
      } catch {
        // skip non-raster
      }
    }
    compareUrlsRef.current = nextCompareUrls;
    setCompareUrls(nextCompareUrls);
    setImages(loadedImgs);

    if (incoming[0]) {
      const bytes = new Uint8Array(await incoming[0].arrayBuffer());
      const exif = parseExifAsciiStrings(bytes);
      setExifLines(exif.length > 0 ? exif : ['No EXIF/XMP/tEXt metadata segments detected in header.']);
      const reader = new FileReader();
      reader.onload = () => setBase64Out(String(reader.result ?? ''));
      reader.readAsDataURL(incoming[0]);
    }
  }, []);

  // Compute ASCII & Palette when primary image changes
  useEffect(() => {
    const img = images[0];
    if (!img) return;
    if (tab === 'ascii') {
      const w = asciiWidth;
      const h = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * w * 0.5));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      const ramp = '@%#*+=-:. ';
      let out = '';
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const i = (y * w + x) * 4;
          if (data[i + 3] < 32) {
            out += ' ';
            continue;
          }
          const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
          out += ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))];
        }
        out += '\n';
      }
      setAsciiOut(out);
    } else if (tab === 'palette') {
      const c = document.createElement('canvas');
      c.width = 48;
      c.height = 48;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, 48, 48);
      const data = ctx.getImageData(0, 0, 48, 48).data;
      const buckets = new Map<string, number>();
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue;
        const r = Math.round(data[i] / 24) * 24;
        const g = Math.round(data[i + 1] / 24) * 24;
        const b = Math.round(data[i + 2] / 24) * 24;
        const hex = `#${[r, g, b].map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('')}`;
        buckets.set(hex, (buckets.get(hex) ?? 0) + 1);
      }
      const sorted = Array.from(buckets.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([hex]) => hex);
      setPaletteColors(sorted);
    }
  }, [images, tab, asciiWidth]);

  // Draw preview canvas for mockup / stitch / bg-gen / placeholder
  useEffect(() => {
    const c = previewCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;

    if (tab === 'mockup' && images[0]) {
      const img = images[0];
      const pad = 64;
      const headerH = mockupType === 'phone' ? 32 : 42;
      const maxW = 1000;
      const scale = Math.min(1, maxW / img.naturalWidth);
      const iw = Math.round(img.naturalWidth * scale);
      const ih = Math.round(img.naturalHeight * scale);
      c.width = iw + pad * 2;
      c.height = ih + headerH + pad * 2;

      const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
      if (bgPreset === 'emerald') {
        grad.addColorStop(0, '#042f2e');
        grad.addColorStop(1, '#10b981');
      } else if (bgPreset === 'amber') {
        grad.addColorStop(0, '#1f1204');
        grad.addColorStop(1, '#f59e0b');
      } else {
        grad.addColorStop(0, '#090d16');
        grad.addColorStop(1, '#312e81');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 18;
      ctx.fillStyle = '#0d1117';
      ctx.beginPath();
      ctx.roundRect(pad, pad, iw, ih + headerH, mockupType === 'phone' ? 28 : 12);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pad, pad, iw, ih + headerH, mockupType === 'phone' ? 28 : 12);
      ctx.clip();

      ctx.fillStyle = '#161b22';
      ctx.fillRect(pad, pad, iw, headerH);
      if (mockupType === 'macos' || mockupType === 'browser') {
        ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(pad + 20 + i * 18, pad + headerH / 2, 5.5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      if (mockupType === 'browser') {
        ctx.fillStyle = '#0d1117';
        ctx.beginPath();
        ctx.roundRect(pad + 88, pad + 9, Math.max(120, iw - 176), 24, 6);
        ctx.fill();
        ctx.fillStyle = '#8b949e';
        ctx.font = '12px monospace';
        ctx.fillText('https://anything2anything.local', pad + 104, pad + 25);
      }
      if (mockupType === 'windows') {
        ctx.fillStyle = '#8b949e';
        ctx.font = '13px monospace';
        ctx.fillText('—   □   ✕', pad + iw - 82, pad + 26);
      }
      ctx.drawImage(img, pad, pad + headerH, iw, ih);
      ctx.restore();
    } else if (tab === 'stitch' && images.length > 0) {
      if (stitchMode === 'vertical') {
        const w = Math.max(...images.map((im) => im.naturalWidth));
        const h = images.reduce((s, im) => s + im.naturalHeight, 0);
        c.width = w;
        c.height = h;
        let y = 0;
        images.forEach((im) => {
          ctx.drawImage(im, 0, y);
          y += im.naturalHeight;
        });
      } else if (stitchMode === 'horizontal') {
        const w = images.reduce((s, im) => s + im.naturalWidth, 0);
        const h = Math.max(...images.map((im) => im.naturalHeight));
        c.width = w;
        c.height = h;
        let x = 0;
        images.forEach((im) => {
          ctx.drawImage(im, x, 0);
          x += im.naturalWidth;
        });
      } else {
        const cols = Math.min(4, Math.max(1, images.length));
        const rows = Math.ceil(images.length / cols);
        const cellW = 320;
        const cellH = 220;
        c.width = cols * cellW;
        c.height = rows * cellH;
        ctx.fillStyle = '#0b1017';
        ctx.fillRect(0, 0, c.width, c.height);
        images.forEach((im, idx) => {
          const cx = (idx % cols) * cellW;
          const cy = Math.floor(idx / cols) * cellH;
          const s = Math.min((cellW - 24) / im.naturalWidth, (cellH - 42) / im.naturalHeight);
          const dw = im.naturalWidth * s;
          const dh = im.naturalHeight * s;
          ctx.drawImage(im, cx + (cellW - dw) / 2, cy + 12, dw, dh);
          ctx.fillStyle = '#10b981';
          ctx.font = '11px monospace';
          ctx.fillText(files[idx]?.name ?? `frame-${idx + 1}`, cx + 14, cy + cellH - 10);
        });
      }
    } else if (tab === 'placeholder') {
      c.width = Math.max(32, Math.min(2400, phW));
      c.height = Math.max(32, Math.min(2400, phH));
      ctx.fillStyle = '#0d131a';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, c.width - 4, c.height - 4);
      ctx.fillStyle = '#e6edf3';
      ctx.font = `bold ${Math.max(14, Math.round(Math.min(c.width, c.height) / 14))}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(phLabel, c.width / 2, c.height / 2);
    } else if (tab === 'bg-gen') {
      c.width = 1200;
      c.height = 675;
      ctx.fillStyle = '#06080c';
      ctx.fillRect(0, 0, c.width, c.height);
      if (bgStyle === 'mesh') {
        const spots = [
          [240, 180, 420, 'rgba(16,185,129,0.55)'],
          [920, 480, 480, 'rgba(245,158,11,0.45)'],
          [740, 160, 380, 'rgba(6,182,212,0.40)'],
        ] as const;
        spots.forEach(([x, y, r, col]) => {
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, col);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, c.width, c.height);
        });
      } else if (bgStyle === 'grid') {
        ctx.strokeStyle = 'rgba(16,185,129,0.22)';
        for (let x = 0; x < c.width; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, c.height);
          ctx.stroke();
        }
        for (let y = 0; y < c.height; y += 40) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(c.width, y);
          ctx.stroke();
        }
      } else if (bgStyle === 'dots') {
        ctx.fillStyle = 'rgba(52,211,153,0.4)';
        for (let y = 16; y < c.height; y += 24) {
          for (let x = 16; x < c.width; x += 24) {
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        const id = ctx.getImageData(0, 0, c.width, c.height);
        for (let i = 0; i < id.data.length; i += 4) {
          const v = Math.floor(Math.random() * 48);
          id.data[i] = v;
          id.data[i + 1] = v + 6;
          id.data[i + 2] = v + 4;
          id.data[i + 3] = 255;
        }
        ctx.putImageData(id, 0, 0);
      }
    }
  }, [tab, images, files, mockupType, bgPreset, stitchMode, phW, phH, phLabel, bgStyle]);

  const buildAnimatedGif = async () => {
    if (images.length === 0) return;
    const w = Math.min(640, images[0].naturalWidth);
    const h = Math.round((images[0].naturalHeight / images[0].naturalWidth) * w);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    const gif = GIFEncoder();
    const delay = Math.round(1000 / Math.max(1, gifFps));

    for (const im of images) {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(im, 0, 0, w, h);
      const rgba = ctx.getImageData(0, 0, w, h).data;
      const palette = quantize(rgba, 256);
      const index = applyPalette(rgba, palette);
      gif.writeFrame(index, w, h, { palette, delay, repeat: 0 });
    }
    gif.finish();
    const bytes = gif.bytes();
    const blob = new Blob([new Uint8Array(bytes).buffer], { type: 'image/gif' });
    setGifUrl(URL.createObjectURL(blob));
    downloadBlob(blob, 'animated.gif');
  };

  const generateFaviconBundle = async () => {
    const sizes = [16, 32, 48, 64, 180, 192, 512];
    const zip = new JSZip();
    const icoEntries: Array<{ size: number; bytes: Uint8Array }> = [];

    for (const sz of sizes) {
      const c = document.createElement('canvas');
      c.width = sz;
      c.height = sz;
      const ctx = c.getContext('2d')!;
      if (images[0]) {
        ctx.drawImage(images[0], 0, 0, sz, sz);
      } else {
        ctx.fillStyle = favBg;
        ctx.beginPath();
        ctx.roundRect(0, 0, sz, sz, sz * 0.2);
        ctx.fill();
        ctx.fillStyle = favFg;
        ctx.font = `bold ${Math.round(sz * 0.52)}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(favText.slice(0, 3), sz / 2, sz / 2 + sz * 0.04);
      }
      const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
      const buf = new Uint8Array(await blob.arrayBuffer());
      zip.file(`icon-${sz}x${sz}.png`, buf);
      if (sz === 16 || sz === 32 || sz === 48) {
        icoEntries.push({ size: sz, bytes: buf });
      }
    }
    const ico = buildMultiIco(icoEntries);
    if (mode === 'ico') {
      downloadBytes(ico, 'favicon.ico', 'image/x-icon');
      setStatusMsg('Exported multi-resolution favicon.ico (16/32/48px)');
      return;
    }
    zip.file('favicon.ico', ico);
    zip.file(
      'site.webmanifest',
      JSON.stringify(
        {
          name: 'anything2anything App',
          icons: [
            { src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
          ],
        },
        null,
        2
      )
    );
    const bundle = await zip.generateAsync({ type: 'blob' });
    downloadBlob(bundle, 'favicon-bundle.zip');
    setStatusMsg('Generated multi-size PNGs + favicon.ico + site.webmanifest ZIP');
  };

  const splitImageTiles = async () => {
    if (!images[0]) return;
    const img = images[0];
    const cols = Math.max(1, Math.floor(splitCols) || 1);
    const rows = Math.max(1, Math.floor(splitRows) || 1);
    const tileW = Math.max(1, Math.floor(img.naturalWidth / cols));
    const tileH = Math.max(1, Math.floor(img.naturalHeight / rows));
    const zip = new JSZip();
    const c = document.createElement('canvas');
    c.width = tileW;
    c.height = tileH;
    const ctx = c.getContext('2d')!;
    for (let r = 0; r < rows; r += 1) {
      for (let col = 0; col < cols; col += 1) {
        ctx.clearRect(0, 0, tileW, tileH);
        ctx.drawImage(img, col * tileW, r * tileH, tileW, tileH, 0, 0, tileW, tileH);
        const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
        zip.file(`tile-r${r + 1}-c${col + 1}.png`, blob);
      }
    }
    downloadBlob(await zip.generateAsync({ type: 'blob' }), 'split-tiles.zip');
  };

  const exportSpriteSheet = async () => {
    if (images.length === 0) return;
    const cols = Math.ceil(Math.sqrt(images.length));
    const cellW = Math.max(...images.map((i) => i.naturalWidth));
    const cellH = Math.max(...images.map((i) => i.naturalHeight));
    const rows = Math.ceil(images.length / cols);
    const c = document.createElement('canvas');
    c.width = cols * cellW;
    c.height = rows * cellH;
    const ctx = c.getContext('2d')!;
    const atlas: Record<string, { x: number; y: number; w: number; h: number }> = {};
    images.forEach((im, idx) => {
      const x = (idx % cols) * cellW;
      const y = Math.floor(idx / cols) * cellH;
      ctx.drawImage(im, x, y);
      atlas[files[idx]?.name ?? `sprite_${idx}`] = { x, y, w: im.naturalWidth, h: im.naturalHeight };
    });
    const zip = new JSZip();
    const pngBlob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
    zip.file('spritesheet.png', pngBlob);
    zip.file('atlas.json', JSON.stringify({ frames: atlas }, null, 2));
    downloadBlob(await zip.generateAsync({ type: 'blob' }), 'spritesheet-bundle.zip');
  };

  const exportSvgToPng = async () => {
    try {
      const vbMatch = svgInput.match(/viewBox\s*=\s*["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);
      const hasW = /\bwidth\s*=\s*["'][\d.]+/i.test(svgInput);
      const hasH = /\bheight\s*=\s*["'][\d.]+/i.test(svgInput);
      let normalized = svgInput;
      if (vbMatch && (!hasW || !hasH)) {
        normalized = svgInput.replace(/<svg\b/i, `<svg width="${vbMatch[1]}" height="${vbMatch[2]}"`);
      }
      const svgBlob = new Blob([normalized], { type: 'image/svg+xml;charset=utf-8' });
      const img = await loadImageFromFile(svgBlob);
      const baseW = img.naturalWidth || (vbMatch ? Number(vbMatch[1]) : 300);
      const baseH = img.naturalHeight || (vbMatch ? Number(vbMatch[2]) : 150);
      const c = document.createElement('canvas');
      c.width = Math.max(64, Math.round(baseW * svgScale));
      c.height = Math.max(64, Math.round(baseH * svgScale));
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      const pngBlob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
      if (!pngBlob) throw new Error('PNG encoding failed');
      downloadBlob(pngBlob, `vector-${svgScale}x.png`);
    } catch (err) {
      setStatusMsg(`Could not render SVG: ${err instanceof Error ? err.message : 'Invalid SVG markup'}`);
    }
  };

  const startWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (!camMountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      setCamStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setStatusMsg(`Camera unavailable: ${err instanceof Error ? err.message : 'Permission denied'}`);
    }
  };

  const snapWebcam = () => {
    const v = videoRef.current;
    if (!v) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth || 1280;
    c.height = v.videoHeight || 720;
    const ctx = c.getContext('2d')!;
    if (camMirror) {
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, 0, 0, c.width, c.height);
    c.toBlob((b) => {
      if (!b) return;
      if (camPhotoUrlRef.current) URL.revokeObjectURL(camPhotoUrlRef.current);
      const u = URL.createObjectURL(b);
      camPhotoUrlRef.current = u;
      setCamPhotoUrl(u);
      downloadBlob(b, `webcam-${Date.now()}.png`);
    }, 'image/png');
  };

  useEffect(() => {
    return () => {
      camStream?.getTracks().forEach((t) => t.stop());
    };
  }, [camStream]);

  const loadSampleImage = async () => {
    const specs = [
      { name: 'a2a-frame-1.png', bg1: '#070a0e', bg2: '#10b981', text: 'FRAME 01' },
      { name: 'a2a-frame-2.png', bg1: '#0b1017', bg2: '#f59e0b', text: 'FRAME 02' },
      { name: 'a2a-frame-3.png', bg1: '#091926', bg2: '#06b6d4', text: 'FRAME 03' },
    ];
    const generated: File[] = [];
    for (const s of specs) {
      const c = document.createElement('canvas');
      c.width = 720;
      c.height = 420;
      const ctx = c.getContext('2d')!;
      const g = ctx.createLinearGradient(0, 0, 720, 420);
      g.addColorStop(0, s.bg1);
      g.addColorStop(1, s.bg2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 720, 420);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(s.text, 360, 215);
      const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
      generated.push(new File([blob], s.name, { type: 'image/png' }));
    }
    await onLoadFiles(
      ['stitch', 'gif', 'sprite', 'compare'].includes(tab) ? generated : [generated[0]]
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5 p-2 terminal-panel rounded-lg font-mono text-[11px]">
        {(
          [
            ['mockup', 'Mockups'],
            ['stitch', 'Stitch/Sheet'],
            ['split', 'Split Tiles'],
            ['compare', 'Compare'],
            ['gif', 'GIF Studio'],
            ['favicon', 'Favicon/ICO'],
            ['sprite', 'Sprite Sheet'],
            ['placeholder', 'Placeholder'],
            ['base64', 'Base64'],
            ['ascii', 'ASCII Art'],
            ['palette', 'Colors'],
            ['exif', 'EXIF/Strip'],
            ['svg-png', 'SVG→PNG'],
            ['bg-gen', 'BG/Mesh'],
            ['webcam', 'Webcam'],
          ] as Array<[SuiteTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-2.5 py-1 rounded border cursor-pointer transition ${
              tab === id
                ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {!['placeholder', 'bg-gen', 'svg-png', 'webcam'].includes(tab) && (
        <DropFileArea
          accept="image/*"
          multiple={['stitch', 'gif', 'sprite', 'compare'].includes(tab)}
          label="Drop image(s) here or click browse"
          onFiles={(f) => void onLoadFiles(f)}
        >
          <button
            type="button"
            onClick={() => void loadSampleImage()}
            className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            <span>Load sample</span>
          </button>
        </DropFileArea>
      )}

      {statusMsg && (
        <div className="p-3 rounded border border-[var(--accent-emerald)] bg-[var(--accent-emerald-dim)] font-mono text-xs text-[var(--accent-emerald-bright)]">
          {statusMsg}
        </div>
      )}

      {tab === 'mockup' && (
        <div className="terminal-panel rounded-lg p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            <select value={mockupType} onChange={(e) => setMockupType(e.target.value as typeof mockupType)} className="terminal-input px-2.5 py-1.5 rounded">
              <option value="macos">macOS Window Frame</option>
              <option value="windows">Windows Frame</option>
              <option value="browser">Browser Address Bar</option>
              <option value="phone">Phone Bezel</option>
              <option value="laptop">Laptop Chassis</option>
            </select>
            <select value={bgPreset} onChange={(e) => setBgPreset(e.target.value)} className="terminal-input px-2.5 py-1.5 rounded">
              <option value="emerald">Emerald</option>
              <option value="amber">Amber Terminal</option>
              <option value="indigo">Deep Indigo</option>
            </select>
            <button
              type="button"
              disabled={!images[0]}
              onClick={() =>
                previewCanvasRef.current?.toBlob((b) => b && downloadBlob(b, `mockup-${mockupType}.png`), 'image/png')
              }
              className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer"
            >
              DOWNLOAD_MOCKUP_PNG
            </button>
          </div>
          {images[0] && <canvas ref={previewCanvasRef} className="max-w-full rounded border border-[var(--border-subtle)] mx-auto" />}
        </div>
      )}

      {tab === 'stitch' && (
        <div className="terminal-panel rounded-lg p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            <select value={stitchMode} onChange={(e) => setStitchMode(e.target.value as typeof stitchMode)} className="terminal-input px-2.5 py-1.5 rounded">
              <option value="vertical">Vertical Stitch</option>
              <option value="horizontal">Horizontal Stitch</option>
              <option value="contact">Contact Sheet Grid</option>
            </select>
            <button
              type="button"
              disabled={images.length === 0}
              onClick={() =>
                previewCanvasRef.current?.toBlob((b) => b && downloadBlob(b, `stitched-${stitchMode}.png`), 'image/png')
              }
              className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer"
            >
              DOWNLOAD_PNG
            </button>
          </div>
          {images.length > 0 && <canvas ref={previewCanvasRef} className="max-w-full rounded border border-[var(--border-subtle)] mx-auto" />}
        </div>
      )}

      {tab === 'split' && (
        <div className="terminal-panel rounded-lg p-4 flex flex-wrap items-center gap-3 font-mono text-xs">
          <label>COLS: <input type="number" min={1} max={12} value={splitCols} onChange={(e) => setSplitCols(Number(e.target.value))} className="terminal-input w-16 px-2 py-1 rounded" /></label>
          <label>ROWS: <input type="number" min={1} max={12} value={splitRows} onChange={(e) => setSplitRows(Number(e.target.value))} className="terminal-input w-16 px-2 py-1 rounded" /></label>
          <button type="button" disabled={!images[0]} onClick={() => void splitImageTiles()} className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer">
            SPLIT_&_DOWNLOAD_ZIP
          </button>
        </div>
      )}

      {tab === 'compare' && (
        <div className="terminal-panel rounded-lg p-4 space-y-3">
          {images.length < 2 ? (
            <p className="font-mono text-xs text-[var(--text-muted)]">Drop 2 images simultaneously (or click LOAD_SAMPLE) to inspect interactive before/after split slider.</p>
          ) : (
            <>
              <input type="range" min={0} max={100} value={compareSlider} onChange={(e) => setCompareSlider(Number(e.target.value))} className="w-full accent-[var(--accent-emerald)]" />
              <div className="relative overflow-hidden rounded border border-[var(--border-subtle)] max-w-3xl mx-auto">
                <img src={compareUrls[1] ?? ''} alt="After" className="w-full h-auto block" />
                <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - compareSlider}% 0 0)` }}>
                  <img src={compareUrls[0] ?? ''} alt="Before" className="w-full h-auto block" />
                </div>
                <div className="absolute top-0 bottom-0 w-0.5 bg-[var(--accent-emerald-bright)] pointer-events-none" style={{ left: `${compareSlider}%` }} />
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'gif' && (
        <div className="terminal-panel rounded-lg p-4 space-y-4 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <label>FPS: <input type="number" min={1} max={30} value={gifFps} onChange={(e) => setGifFps(Number(e.target.value))} className="terminal-input w-16 px-2 py-1 rounded" /></label>
            <button type="button" disabled={images.length === 0} onClick={() => void buildAnimatedGif()} className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer">
              ENCODE_ANIMATED_GIF ({images.length} frames)
            </button>
          </div>
          {gifUrl && <img src={gifUrl} alt="Animated GIF" className="max-h-72 rounded border border-[var(--border-subtle)]" />}
          {extractedFrames.length > 0 && (
            <div className="space-y-2">
              <div className="text-[var(--accent-emerald)]">EXTRACTED {extractedFrames.length} GIF FRAMES:</div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {extractedFrames.map((f) => (
                  <button key={f.idx} type="button" onClick={() => downloadBlob(f.blob, `frame-${f.idx}.png`)} className="terminal-elevated p-1 rounded cursor-pointer">
                    <img src={f.url} alt={`Frame ${f.idx}`} className="w-full rounded" />
                    <div className="text-[10px] mt-1">#{f.idx}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'favicon' && (
        <div className="terminal-panel rounded-lg p-4 space-y-4 font-mono text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label>MONOGRAM / TEXT <input type="text" value={favText} onChange={(e) => setFavText(e.target.value)} className="terminal-input w-full px-2.5 py-1.5 rounded mt-1" /></label>
            <label>BACKGROUND <input type="color" value={favBg} onChange={(e) => setFavBg(e.target.value)} className="w-full h-9 mt-1 cursor-pointer" /></label>
            <label>FOREGROUND <input type="color" value={favFg} onChange={(e) => setFavFg(e.target.value)} className="w-full h-9 mt-1 cursor-pointer" /></label>
          </div>
          <button type="button" onClick={() => void generateFaviconBundle()} className="terminal-btn-primary px-4 py-2 rounded cursor-pointer">
            GENERATE_FAVICON_ICO_&_PNG_ZIP
          </button>
        </div>
      )}

      {tab === 'sprite' && (
        <div className="terminal-panel rounded-lg p-4 font-mono text-xs">
          <button type="button" disabled={images.length === 0} onClick={() => void exportSpriteSheet()} className="terminal-btn-primary px-4 py-2 rounded cursor-pointer">
            PACK_SPRITE_SHEET_PNG_&_ATLAS_JSON ({images.length} sprites)
          </button>
        </div>
      )}

      {tab === 'placeholder' && (
        <div className="terminal-panel rounded-lg p-4 space-y-4 font-mono text-xs">
          <div className="flex flex-wrap gap-3">
            <label>WIDTH <input type="number" value={phW} onChange={(e) => setPhW(Number(e.target.value))} className="terminal-input w-24 px-2 py-1 rounded" /></label>
            <label>HEIGHT <input type="number" value={phH} onChange={(e) => setPhH(Number(e.target.value))} className="terminal-input w-24 px-2 py-1 rounded" /></label>
            <label>LABEL <input type="text" value={phLabel} onChange={(e) => setPhLabel(e.target.value)} className="terminal-input w-52 px-2 py-1 rounded" /></label>
            <button
              type="button"
              onClick={() => previewCanvasRef.current?.toBlob((b) => b && downloadBlob(b, `placeholder-${phW}x${phH}.png`), 'image/png')}
              className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer"
            >
              DOWNLOAD_PNG
            </button>
          </div>
          <canvas ref={previewCanvasRef} className="max-w-full rounded border border-[var(--border-subtle)]" />
        </div>
      )}

      {tab === 'base64' && <CodeBlock title="Data URI" value={base64Out} filename="image-base64.txt" />}

      {tab === 'ascii' && (
        <div className="space-y-3">
          <div className="terminal-panel rounded-lg p-3 flex items-center gap-3 font-mono text-xs">
            <span>Width (chars): {asciiWidth}</span>
            <input type="range" min={30} max={140} value={asciiWidth} onChange={(e) => setAsciiWidth(Number(e.target.value))} className="flex-1 accent-[var(--accent-emerald)]" />
          </div>
          <CodeBlock title="ASCII art" value={asciiOut} filename="ascii-art.txt" />
        </div>
      )}

      {tab === 'palette' && (
        <div className="terminal-panel rounded-lg p-4 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {paletteColors.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => void copyToClipboard(hex)}
                className="terminal-elevated rounded p-2 text-left cursor-pointer hover:border-[var(--accent-emerald)]"
              >
                <div className="h-12 rounded mb-1.5 border border-black/20" style={{ backgroundColor: hex }} />
                <div className="font-mono text-xs text-[var(--text-primary)]">{hex}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === 'exif' && (
        <div className="terminal-panel rounded-lg p-4 space-y-3 font-mono text-xs">
          {files[0] && (
            <div className="text-[var(--text-secondary)]">
              FILE: {files[0].name} · {formatBytes(files[0].size)}
            </div>
          )}
          <div className="space-y-1.5 bg-[var(--bg-input)] p-3 rounded border border-[var(--border-subtle)]">
            {exifLines.map((line, i) => (
              <div key={i} className="text-[var(--text-primary)] break-all">{line}</div>
            ))}
          </div>
          {images[0] && (
            <button
              type="button"
              onClick={() => {
                const c = document.createElement('canvas');
                c.width = images[0].naturalWidth;
                c.height = images[0].naturalHeight;
                c.getContext('2d')!.drawImage(images[0], 0, 0);
                const origType = files[0]?.type;
                const keepMime = origType === 'image/png' || origType === 'image/webp' ? origType : 'image/jpeg';
                const ext = keepMime === 'image/png' ? 'png' : keepMime === 'image/webp' ? 'webp' : 'jpg';
                c.toBlob((b) => b && downloadBlob(b, `${stripExt(files[0]?.name ?? 'photo')}-clean.${ext}`), keepMime, keepMime === 'image/png' ? undefined : 0.94);
              }}
              className="terminal-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Remove metadata &amp; download</span>
            </button>
          )}
        </div>
      )}

      {tab === 'svg-png' && (
        <div className="terminal-panel rounded-lg p-4 space-y-3 font-mono text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <textarea
              value={svgInput}
              onChange={(e) => setSvgInput(e.target.value)}
              rows={7}
              className="terminal-input w-full p-3 rounded"
            />
            <div
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 flex items-center justify-center min-h-36"
              dangerouslySetInnerHTML={{
                __html: DOMPurify.sanitize(svgInput, { USE_PROFILES: { svg: true, svgFilters: true } }),
              }}
            />
          </div>
          <div className="flex items-center gap-3">
            <select value={svgScale} onChange={(e) => setSvgScale(Number(e.target.value))} className="terminal-input px-2.5 py-1.5 rounded">
              <option value={1}>1x Scale</option>
              <option value={2}>2x Retina</option>
              <option value={4}>4x Ultra</option>
            </select>
            <button type="button" onClick={() => void exportSvgToPng()} className="terminal-btn-primary px-4 py-1.5 rounded cursor-pointer">
              RASTERIZE_SVG_TO_PNG
            </button>
          </div>
        </div>
      )}

      {tab === 'bg-gen' && (
        <div className="terminal-panel rounded-lg p-4 space-y-3 font-mono text-xs">
          <div className="flex flex-wrap gap-2">
            {(['grid', 'mesh', 'dots', 'noise'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setBgStyle(s)}
                className={`px-3 py-1 rounded border uppercase cursor-pointer ${
                  bgStyle === s ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald)] border-[var(--accent-emerald)]' : 'terminal-btn-secondary'
                }`}
              >
                {s}
              </button>
            ))}
            <button
              type="button"
              onClick={() => previewCanvasRef.current?.toBlob((b) => b && downloadBlob(b, `a2a-bg-${bgStyle}.png`), 'image/png')}
              className="terminal-btn-primary px-3 py-1 rounded ml-auto cursor-pointer"
            >
              EXPORT_1200x675_PNG
            </button>
          </div>
          <canvas ref={previewCanvasRef} className="w-full rounded border border-[var(--border-subtle)]" />
        </div>
      )}

      {tab === 'webcam' && (
        <div className="terminal-panel rounded-lg p-4 space-y-3 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void startWebcam()} className="terminal-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer">
              <Camera className="w-3.5 h-3.5" />
              <span>Start camera</span>
            </button>
            <button type="button" disabled={!camStream} onClick={snapWebcam} className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer">
              CAPTURE_PNG
            </button>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={camMirror} onChange={(e) => setCamMirror(e.target.checked)} />
              <span>MIRROR</span>
            </label>
          </div>
          <video ref={videoRef} autoPlay playsInline muted className={`w-full max-h-96 rounded bg-black ${camMirror ? '-scale-x-100' : ''}`} />
          {camPhotoUrl && <img src={camPhotoUrl} alt="Webcam snapshot" className="max-h-52 rounded border border-[var(--accent-emerald)]" />}
        </div>
      )}
    </div>
  );
}
