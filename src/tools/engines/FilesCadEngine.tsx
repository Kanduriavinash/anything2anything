import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Download, FolderOpen, Lock, Minus, Plus, RotateCcw, Sparkles, Unlock } from 'lucide-react';
import { CodeBlock } from '../../components/common/CodeBlock';
import { DropFileArea } from '../../components/common/DropFileArea';
import { bytesToBase64, downloadBlob, downloadBytes, downloadText, formatBytes } from '../../utils/download';
import { detectMagicSignature, md5Bytes, shaDigestHex, shannonEntropy } from '../../utils/hashUtils';
import { decryptAesGcmBytes, encryptAesGcmBytes, sanitizeForPdfFont } from '../../utils/pdfUtils';

type FilesTab = 'zip' | 'inspect' | 'hex' | 'batch' | 'crypto' | 'dxf';

function resolveFilesTab(mode: string): FilesTab {
  if (mode.startsWith('zip-')) return 'zip';
  if (mode === 'hex-viewer') return 'hex';
  if (mode === 'duplicates' || mode === 'batch-rename' || mode === 'size-analyzer' || mode === 'folder-inspector')
    return 'batch';
  if (mode.startsWith('encrypt-') || mode.startsWith('decrypt-')) return 'crypto';
  if (mode.startsWith('dxf-')) return 'dxf';
  return 'inspect';
}

// ==================== PURE-TS DXF CAD PARSER ====================
interface DxfEntity {
  type: string;
  layer: string;
  colorIndex?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  cx?: number;
  cy?: number;
  r?: number;
  startAngle?: number;
  endAngle?: number;
  points?: Array<{ x: number; y: number }>;
  text?: string;
  height?: number;
}

interface ParsedDxf {
  entities: DxfEntity[];
  layers: string[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

const ACI_COLORS: Record<number, string> = {
  1: '#ef4444',
  2: '#f59e0b',
  3: '#10b981',
  4: '#06b6d4',
  5: '#3b82f6',
  6: '#d946ef',
  7: '#e6edf3',
  8: '#64748b',
};

function parseAsciiDxf(text: string): ParsedDxf {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const pairs: Array<[number, string]> = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = parseInt(lines[i].trim(), 10);
    if (!Number.isNaN(code)) pairs.push([code, lines[i + 1].trim()]);
  }

  let inEntities = false;
  let lastCode0Section = false;
  const entities: DxfEntity[] = [];
  let cur: DxfEntity | null = null;
  let polyPoints: Array<{ x: number; y: number }> = [];
  let inPolyline = false;
  let pendingX = 0;
  let hasPendingX = false;

  const flushCur = () => {
    if (!cur) return;
    if (cur.type === 'LWPOLYLINE' || cur.type === 'POLYLINE' || cur.type === 'SPLINE') {
      cur.points = polyPoints;
    }
    entities.push(cur);
    cur = null;
    polyPoints = [];
    hasPendingX = false;
    inPolyline = false;
  };

  for (let i = 0; i < pairs.length; i += 1) {
    const [code, val] = pairs[i];
    if (code === 0 && val === 'SECTION') {
      lastCode0Section = true;
      continue;
    }
    if (code === 2 && lastCode0Section) {
      lastCode0Section = false;
      if (val === 'ENTITIES') inEntities = true;
      continue;
    }
    lastCode0Section = false;
    if (code === 0 && val === 'ENDSEC' && inEntities) {
      flushCur();
      break;
    }
    if (!inEntities) continue;

    if (code === 0) {
      if (inPolyline && val === 'VERTEX') {
        polyPoints.push({ x: 0, y: 0 });
        continue;
      }
      if (inPolyline && val === 'SEQEND') {
        flushCur();
        continue;
      }
      flushCur();
      if (['LINE', 'LWPOLYLINE', 'POLYLINE', 'CIRCLE', 'ARC', 'ELLIPSE', 'SPLINE', 'POINT', 'TEXT', 'MTEXT'].includes(val)) {
        cur = { type: val, layer: '0' };
        if (val === 'POLYLINE') inPolyline = true;
      }
      continue;
    }

    if (!cur) continue;
    const num = parseFloat(val);

    if (inPolyline && polyPoints.length > 0) {
      const last = polyPoints[polyPoints.length - 1];
      if (code === 10) last.x = num;
      else if (code === 20) last.y = num;
      continue;
    }

    if (code === 8) cur.layer = val;
    else if (code === 62) cur.colorIndex = num;
    else if (cur.type === 'LWPOLYLINE' || cur.type === 'SPLINE') {
      if (code === 10) {
        pendingX = num;
        hasPendingX = true;
      } else if (code === 20 && hasPendingX) {
        polyPoints.push({ x: pendingX, y: num });
        hasPendingX = false;
      }
    } else if (cur.type === 'LINE') {
      if (code === 10) cur.x1 = num;
      else if (code === 20) cur.y1 = num;
      else if (code === 11) cur.x2 = num;
      else if (code === 21) cur.y2 = num;
    } else if (cur.type === 'CIRCLE' || cur.type === 'ARC') {
      if (code === 10) cur.cx = num;
      else if (code === 20) cur.cy = num;
      else if (code === 40) cur.r = num;
      else if (code === 50) cur.startAngle = num;
      else if (code === 51) cur.endAngle = num;
    } else if (cur.type === 'POINT' || cur.type === 'TEXT' || cur.type === 'MTEXT') {
      if (code === 10) cur.x1 = num;
      else if (code === 20) cur.y1 = num;
      else if (code === 40) cur.height = num;
      else if (code === 1) cur.text = val.replace(/\\[A-Za-z][^;]*;/g, '').replace(/[{}]/g, '');
    }
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const expand = (x?: number, y?: number) => {
    if (x === undefined || y === undefined || !Number.isFinite(x) || !Number.isFinite(y)) return;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  };

  const layerSet = new Set<string>();
  for (const e of entities) {
    layerSet.add(e.layer);
    expand(e.x1, e.y1);
    expand(e.x2, e.y2);
    if (e.cx !== undefined && e.cy !== undefined && e.r !== undefined) {
      expand(e.cx - e.r, e.cy - e.r);
      expand(e.cx + e.r, e.cy + e.r);
    }
    e.points?.forEach((pt) => expand(pt.x, pt.y));
  }

  if (!Number.isFinite(minX)) {
    minX = 0;
    minY = 0;
    maxX = 100;
    maxY = 100;
  }

  return { entities, layers: Array.from(layerSet).sort(), bounds: { minX, minY, maxX, maxY } };
}

const SAMPLE_DXF = `0
SECTION
2
ENTITIES
0
LWPOLYLINE
8
WALLS
62
3
10
0
20
0
10
420
20
0
10
420
20
280
10
0
20
280
10
0
20
0
0
LINE
8
WALLS
62
3
10
200
20
0
11
200
21
190
0
ARC
8
DOORS
62
2
10
200
20
190
40
55
50
0
51
90
0
CIRCLE
8
FURNITURE
62
4
10
310
20
140
40
42
0
LINE
8
FURNITURE
62
4
10
40
20
60
11
150
21
60
0
LINE
8
FURNITURE
62
4
10
150
20
60
11
150
21
220
0
LINE
8
FURNITURE
62
4
10
150
20
220
11
40
21
220
0
LINE
8
FURNITURE
62
4
10
40
20
220
11
40
21
60
0
TEXT
8
LABELS
62
7
10
60
20
250
40
14
1
STUDIO FLOORPLAN // 420x280
0
TEXT
8
LABELS
62
2
10
245
20
75
40
11
1
CONFERENCE ZONE
0
ENDSEC
0
EOF`;

export function FilesCadEngine({ mode }: { mode: string }) {
  const [tab, setTab] = useState<FilesTab>(() => resolveFilesTab(mode));
  const [files, setFiles] = useState<File[]>([]);
  const [primaryBytes, setPrimaryBytes] = useState<Uint8Array | null>(null);
  const [status, setStatus] = useState('');

  // ZIP
  const [zipEntries, setZipEntries] = useState<Array<{ name: string; dir: boolean; size: number; obj: JSZip.JSZipObject }>>([]);

  // Inspect / Hex
  const [inspectText, setInspectText] = useState('');
  const [hexOffset, setHexOffset] = useState(0);

  // Batch / Dupes / Rename
  const [renamePrefix, setRenamePrefix] = useState('a2a_');
  const [renameFind, setRenameFind] = useState('');
  const [renameReplace, setRenameReplace] = useState('');
  const [dupeReport, setDupeReport] = useState('');

  // Crypto
  const [cryptoPass, setCryptoPass] = useState('');
  const [cryptoPlainText, setCryptoPlainText] = useState('Top secret note');
  const [cryptoResultText, setCryptoResultText] = useState('');

  // DXF
  const [dxfData, setDxfData] = useState<ParsedDxf | null>(null);
  const [dxfDark, setDxfDark] = useState(true);
  const [hiddenLayers, setHiddenLayers] = useState<Set<string>>(new Set());
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragPanRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const dxfCanvasRef = useRef<HTMLCanvasElement>(null);
  const loadSeqRef = useRef(0);

  useEffect(() => {
    setTab(resolveFilesTab(mode));
  }, [mode]);

  useEffect(() => {
    const c = dxfCanvasRef.current;
    if (!c || tab !== 'dxf') return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom((z) => Math.max(0.2, Math.min(12, z * (e.deltaY < 0 ? 1.12 : 0.9))));
    };
    c.addEventListener('wheel', onWheel, { passive: false });
    return () => c.removeEventListener('wheel', onWheel);
  }, [tab, dxfData]);

  const handleFiles = useCallback(async (incoming: File[]) => {
    const seq = ++loadSeqRef.current;
    setFiles(incoming);
    if (incoming.length === 0) return;
    const f = incoming[0];
    const buf = new Uint8Array(await f.arrayBuffer());
    if (seq !== loadSeqRef.current) return;
    setPrimaryBytes(buf);
    setHexOffset(0);

    // Inspect details
    const [s1, s256, s512] = await Promise.all([
      shaDigestHex('SHA-1', buf),
      shaDigestHex('SHA-256', buf),
      shaDigestHex('SHA-512', buf),
    ]);
    if (seq !== loadSeqRef.current) return;
    const md5 = md5Bytes(buf);
    const ent = shannonEntropy(buf);
    const entNote = buf.length > 262144 ? ' (first 256 KB sampled)' : '';
    setInspectText(
      [
        `FILE_NAME: ${f.name}`,
        `BYTE_SIZE: ${formatBytes(f.size)} (${f.size} bytes)`,
        `MIME_BROWSER: ${f.type || '(unknown)'}`,
        `MAGIC_BYTES: ${detectMagicSignature(buf)}`,
        `SHANNON_ENTROPY: ${ent.toFixed(4)} bits/byte (${ent > 7.5 ? 'compressed/encrypted' : 'structured/text'})${entNote}`,
        `MD5:     ${md5}`,
        `SHA-1:   ${s1}`,
        `SHA-256: ${s256}`,
        `SHA-512: ${s512}`,
      ].join('\n')
    );

    // Check ZIP (clear stale entries on non-ZIP files)
    if (f.name.toLowerCase().endsWith('.zip') || (buf[0] === 0x50 && buf[1] === 0x4b)) {
      try {
        const zip = await JSZip.loadAsync(buf);
        if (seq !== loadSeqRef.current) return;
        const items = Object.values(zip.files).map((z) => ({
          name: z.name,
          dir: z.dir,
          size: (z as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0,
          obj: z,
        }));
        setZipEntries(items);
      } catch {
        if (seq === loadSeqRef.current) setZipEntries([]);
      }
    } else {
      setZipEntries([]);
    }

    // Check DXF (clear stale CAD data on non-DXF files)
    if (f.name.toLowerCase().endsWith('.dxf')) {
      const txt = new TextDecoder().decode(buf);
      setDxfData(parseAsciiDxf(txt));
      setHiddenLayers(new Set());
      setZoom(1);
      setPan({ x: 0, y: 0 });
      if (mode.startsWith('dxf-')) setTab('dxf');
    } else {
      setDxfData(null);
    }

    // Check duplicates / size breakdown across batch (reuse buffer for index 0)
    const hashMap = new Map<string, string[]>();
    const extSizes = new Map<string, number>();
    for (let i = 0; i < incoming.length; i += 1) {
      const item = incoming[i];
      const h = i === 0 ? s256 : await shaDigestHex('SHA-256', new Uint8Array(await item.arrayBuffer()));
      if (seq !== loadSeqRef.current) return;
      const displayName = (item as File & { webkitRelativePath?: string }).webkitRelativePath || item.name;
      hashMap.set(h, [...(hashMap.get(h) ?? []), displayName]);
      const ext = item.name.includes('.') ? item.name.split('.').pop()!.toLowerCase() : '(none)';
      extSizes.set(ext, (extSizes.get(ext) ?? 0) + item.size);
    }
    const dupes = Array.from(hashMap.entries()).filter(([, names]) => names.length > 1);
    const lines = [
      `Total files: ${incoming.length} · Total size: ${formatBytes(incoming.reduce((s, x) => s + x.size, 0))}`,
      `Duplicate groups: ${dupes.length}`,
      ...dupes.map(([h, names]) => `  [${h.slice(0, 12)}...] -> ${names.join(', ')}`),
      '',
      'By extension:',
      ...Array.from(extSizes.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([e, sz]) => `  .${e}: ${formatBytes(sz)}`),
    ];
    setDupeReport(lines.join('\n'));
  }, [mode]);

  // Draw DXF canvas
  useEffect(() => {
    const c = dxfCanvasRef.current;
    if (!c || !dxfData || tab !== 'dxf') return;
    const ctx = c.getContext('2d')!;
    const W = 960;
    const H = 560;
    c.width = W;
    c.height = H;

    ctx.fillStyle = dxfDark ? '#06090e' : '#f8fafc';
    ctx.fillRect(0, 0, W, H);

    // Subtle CAD grid
    ctx.strokeStyle = dxfDark ? 'rgba(16,185,129,0.08)' : 'rgba(15,23,42,0.06)';
    for (let x = 0; x < W; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    const { minX, minY, maxX, maxY } = dxfData.bounds;
    const bw = Math.max(1, maxX - minX);
    const bh = Math.max(1, maxY - minY);
    const baseScale = Math.min((W - 80) / bw, (H - 80) / bh) * zoom;
    const cx = W / 2 + pan.x;
    const cy = H / 2 + pan.y;
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    const tx = (x: number) => cx + (x - midX) * baseScale;
    const ty = (y: number) => cy - (y - midY) * baseScale; // DXF +Y is UP

    dxfData.entities.forEach((e) => {
      if (hiddenLayers.has(e.layer)) return;
      const stroke =
        e.colorIndex && ACI_COLORS[e.colorIndex]
          ? e.colorIndex === 7 && !dxfDark
            ? '#0f172a'
            : ACI_COLORS[e.colorIndex]
          : dxfDark
            ? '#34d399'
            : '#0f172a';
      ctx.strokeStyle = stroke;
      ctx.fillStyle = stroke;
      ctx.lineWidth = 1.6;

      if (e.type === 'LINE' && e.x1 !== undefined && e.y1 !== undefined && e.x2 !== undefined && e.y2 !== undefined) {
        ctx.beginPath();
        ctx.moveTo(tx(e.x1), ty(e.y1));
        ctx.lineTo(tx(e.x2), ty(e.y2));
        ctx.stroke();
      } else if ((e.type === 'LWPOLYLINE' || e.type === 'POLYLINE' || e.type === 'SPLINE') && e.points && e.points.length > 1) {
        ctx.beginPath();
        ctx.moveTo(tx(e.points[0].x), ty(e.points[0].y));
        e.points.slice(1).forEach((pt) => ctx.lineTo(tx(pt.x), ty(pt.y)));
        ctx.stroke();
      } else if (e.type === 'CIRCLE' && e.cx !== undefined && e.cy !== undefined && e.r !== undefined) {
        ctx.beginPath();
        ctx.arc(tx(e.cx), ty(e.cy), Math.max(1, e.r * baseScale), 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.type === 'ARC' && e.cx !== undefined && e.cy !== undefined && e.r !== undefined) {
        const sa = -((e.endAngle ?? 90) * Math.PI) / 180;
        const ea = -((e.startAngle ?? 0) * Math.PI) / 180;
        ctx.beginPath();
        ctx.arc(tx(e.cx), ty(e.cy), Math.max(1, e.r * baseScale), sa, ea);
        ctx.stroke();
      } else if ((e.type === 'TEXT' || e.type === 'MTEXT') && e.x1 !== undefined && e.y1 !== undefined && e.text) {
        ctx.font = `${Math.max(10, Math.min(28, (e.height ?? 10) * baseScale * 0.9))}px monospace`;
        ctx.fillText(e.text, tx(e.x1), ty(e.y1));
      }
    });
  }, [dxfData, tab, dxfDark, hiddenLayers, zoom, pan]);

  const hexDump = useMemo(() => {
    if (!primaryBytes) return '';
    const slice = primaryBytes.slice(hexOffset, hexOffset + 512);
    const rows: string[] = [];
    for (let i = 0; i < slice.length; i += 16) {
      const addr = (hexOffset + i).toString(16).padStart(8, '0');
      const chunk = slice.slice(i, i + 16);
      const hexCols = Array.from(chunk)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join(' ')
        .padEnd(47, ' ');
      const ascii = Array.from(chunk)
        .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
        .join('');
      rows.push(`${addr}  ${hexCols}  |${ascii}|`);
    }
    return rows.join('\n');
  }, [primaryBytes, hexOffset]);

  const escapeXml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const arcPoints = (cx: number, cy: number, r: number, startDeg = 0, endDeg = 90, segs = 24) => {
    let sweep = (endDeg - startDeg) % 360;
    if (sweep <= 0) sweep += 360;
    const pts: Array<{ x: number; y: number }> = [];
    for (let k = 0; k <= segs; k += 1) {
      const rad = ((startDeg + (sweep * k) / segs) * Math.PI) / 180;
      pts.push({ x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) });
    }
    return pts;
  };

  const exportDxfSvg = () => {
    if (!dxfData) return;
    const { minX, minY, maxX, maxY } = dxfData.bounds;
    const w = Math.max(10, maxX - minX);
    const h = Math.max(10, maxY - minY);
    const elems: string[] = [];
    dxfData.entities.forEach((e) => {
      if (hiddenLayers.has(e.layer)) return;
      const stroke = e.colorIndex && ACI_COLORS[e.colorIndex] ? ACI_COLORS[e.colorIndex] : '#10b981';
      if (e.type === 'LINE' && e.x1 !== undefined && e.y1 !== undefined && e.x2 !== undefined && e.y2 !== undefined) {
        elems.push(`<line x1="${e.x1}" y1="${maxY - e.y1 + minY}" x2="${e.x2}" y2="${maxY - e.y2 + minY}" stroke="${stroke}" stroke-width="1.5"/>`);
      } else if (e.points && e.points.length > 1) {
        const pts = e.points.map((p) => `${p.x},${maxY - p.y + minY}`).join(' ');
        elems.push(`<polyline fill="none" stroke="${stroke}" stroke-width="1.5" points="${pts}"/>`);
      } else if (e.type === 'CIRCLE' && e.cx !== undefined && e.cy !== undefined && e.r !== undefined) {
        elems.push(`<circle cx="${e.cx}" cy="${maxY - e.cy + minY}" r="${e.r}" fill="none" stroke="${stroke}" stroke-width="1.5"/>`);
      } else if (e.type === 'ARC' && e.cx !== undefined && e.cy !== undefined && e.r !== undefined) {
        const pts = arcPoints(e.cx, e.cy, e.r, e.startAngle, e.endAngle)
          .map((p) => `${p.x.toFixed(3)},${(maxY - p.y + minY).toFixed(3)}`)
          .join(' ');
        elems.push(`<polyline fill="none" stroke="${stroke}" stroke-width="1.5" points="${pts}"/>`);
      } else if ((e.type === 'TEXT' || e.type === 'MTEXT') && e.x1 !== undefined && e.y1 !== undefined && e.text) {
        elems.push(`<text x="${e.x1}" y="${maxY - e.y1 + minY}" fill="${stroke}" font-family="monospace" font-size="${e.height ?? 12}">${escapeXml(e.text)}</text>`);
      }
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX - 10} ${minY - 10} ${w + 20} ${h + 20}" style="background:#06090e">${elems.join('')}</svg>`;
    downloadText(svg, 'drawing.svg', 'image/svg+xml');
  };

  const exportDxfPdf = async () => {
    if (!dxfData) return;
    try {
      const doc = await PDFDocument.create();
      const page = doc.addPage([841.89, 595.28]); // A4 Landscape
      const font = await doc.embedFont(StandardFonts.Courier);
      const { minX, minY, maxX, maxY } = dxfData.bounds;
      const scale = Math.min(760 / Math.max(1, maxX - minX), 515 / Math.max(1, maxY - minY));
      const px = (x: number) => 40 + (x - minX) * scale;
      const py = (y: number) => 40 + (y - minY) * scale;
      let replacedChars = 0;

      dxfData.entities.forEach((e) => {
        if (hiddenLayers.has(e.layer)) return;
        const col = rgb(0.05, 0.2, 0.15);
        if (e.type === 'LINE' && e.x1 !== undefined && e.y1 !== undefined && e.x2 !== undefined && e.y2 !== undefined) {
          page.drawLine({ start: { x: px(e.x1), y: py(e.y1) }, end: { x: px(e.x2), y: py(e.y2) }, thickness: 1, color: col });
        } else if (e.points && e.points.length > 1) {
          for (let i = 0; i + 1 < e.points.length; i += 1) {
            page.drawLine({
              start: { x: px(e.points[i].x), y: py(e.points[i].y) },
              end: { x: px(e.points[i + 1].x), y: py(e.points[i + 1].y) },
              thickness: 1,
              color: col,
            });
          }
        } else if (e.type === 'CIRCLE' && e.cx !== undefined && e.cy !== undefined && e.r !== undefined) {
          page.drawCircle({ x: px(e.cx), y: py(e.cy), size: e.r * scale, borderWidth: 1, borderColor: col });
        } else if (e.type === 'ARC' && e.cx !== undefined && e.cy !== undefined && e.r !== undefined) {
          const pts = arcPoints(e.cx, e.cy, e.r, e.startAngle, e.endAngle);
          for (let i = 0; i + 1 < pts.length; i += 1) {
            page.drawLine({
              start: { x: px(pts[i].x), y: py(pts[i].y) },
              end: { x: px(pts[i + 1].x), y: py(pts[i + 1].y) },
              thickness: 1,
              color: col,
            });
          }
        } else if ((e.type === 'TEXT' || e.type === 'MTEXT') && e.x1 !== undefined && e.y1 !== undefined && e.text) {
          const cleaned = sanitizeForPdfFont(e.text, font);
          replacedChars += cleaned.replaced;
          page.drawText(cleaned.safe, { x: px(e.x1), y: py(e.y1), size: Math.max(8, (e.height ?? 10) * scale), font, color: col });
        }
      });
      downloadBytes(await doc.save(), 'cad-drawing.pdf', 'application/pdf');
      setStatus(
        replacedChars > 0
          ? `Exported cad-drawing.pdf (${replacedChars} non-Latin character(s) replaced with "?" for standard PDF font).`
          : 'Exported cad-drawing.pdf.'
      );
    } catch (err) {
      setStatus(`Error exporting PDF: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5 p-2 terminal-panel rounded-lg font-mono text-[11px]">
        {(
          [
            ['zip', 'ZIP Archive'],
            ['inspect', 'Inspector & Hash'],
            ['hex', 'Hex Viewer'],
            ['batch', 'Dupes / Rename / Size'],
            ['crypto', 'AES-256 Encrypt/Decrypt'],
            ['dxf', 'DXF CAD & DXF→PDF'],
          ] as Array<[FilesTab, string]>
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

      <DropFileArea
        multiple
        label="Drop any file(s), .zip archive, or .dxf CAD file"
        onFiles={(f) => void handleFiles(f)}
      >
        {tab === 'dxf' && (
          <button
            type="button"
            onClick={() => {
              setDxfData(parseAsciiDxf(SAMPLE_DXF));
              setHiddenLayers(new Set());
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            <span>Load sample DXF</span>
          </button>
        )}
        {tab === 'zip' && (
          <button
            type="button"
            onClick={async () => {
              const sampleFiles = [
                new File(['{"app":"anything2anything","local":true}'], 'config.json', { type: 'application/json' }),
                new File(['# Sample Bundle\nGenerated locally.\n'], 'README.md', { type: 'text/markdown' }),
              ];
              await handleFiles(sampleFiles);
            }}
            className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            <span>Load sample files</span>
          </button>
        )}
        {tab === 'batch' && (
          <label className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer">
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Select folder</span>
            <input
              type="file"
              webkitdirectory=""
              multiple
              className="hidden"
              onChange={(e) => {
                const list = Array.from(e.target.files ?? []);
                if (list.length > 0) void handleFiles(list);
              }}
            />
          </label>
        )}
      </DropFileArea>

      {status && (
        <div className="p-2.5 rounded border border-[var(--accent-emerald)] bg-[var(--accent-emerald-dim)] font-mono text-xs text-[var(--accent-emerald-bright)]">
          {status}
        </div>
      )}

      {tab === 'zip' && (
        <div className="terminal-panel rounded-lg p-4 space-y-4 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={files.length === 0}
              onClick={async () => {
                const zip = new JSZip();
                const used = new Set<string>();
                for (const f of files) {
                  const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
                  let entryName = rel;
                  let n = 2;
                  while (used.has(entryName)) {
                    const dot = rel.lastIndexOf('.');
                    entryName = dot > 0 ? `${rel.slice(0, dot)}_${n}${rel.slice(dot)}` : `${rel}_${n}`;
                    n += 1;
                  }
                  used.add(entryName);
                  zip.file(entryName, f);
                }
                const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
                downloadBlob(blob, 'archive.zip');
                setStatus(`Created archive.zip (${formatBytes(blob.size)})`);
              }}
              className="terminal-btn-primary px-4 py-2 rounded cursor-pointer"
            >
              Create ZIP ({files.length} files)
            </button>
          </div>
          {zipEntries.length > 0 && (
            <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded">
              {zipEntries.map((entry) => (
                <div key={entry.name} className="flex items-center justify-between px-3 py-2">
                  <span className="truncate">{entry.name}</span>
                  {!entry.dir && (
                    <button
                      type="button"
                      onClick={async () => {
                        const b = await entry.obj.async('blob');
                        downloadBlob(b, entry.name.split('/').pop() ?? entry.name);
                      }}
                      className="terminal-btn-secondary px-2 py-0.5 rounded text-[11px] cursor-pointer"
                    >
                      EXTRACT ({formatBytes(entry.size)})
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'inspect' && <CodeBlock title="File info & hashes" value={inspectText} filename="file-inspect.txt" />}

      {tab === 'hex' && (
        <div className="space-y-3">
          <div className="terminal-panel rounded-lg p-3 flex items-center justify-between font-mono text-xs">
            <span>OFFSET: 0x{hexOffset.toString(16)} ({primaryBytes ? formatBytes(primaryBytes.length) : '0 B'})</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={hexOffset === 0}
                onClick={() => setHexOffset((o) => Math.max(0, o - 512))}
                className="terminal-btn-secondary px-2.5 py-1 rounded cursor-pointer"
              >
                PREV_512B
              </button>
              <button
                type="button"
                disabled={!primaryBytes || hexOffset + 512 >= primaryBytes.length}
                onClick={() => setHexOffset((o) => o + 512)}
                className="terminal-btn-secondary px-2.5 py-1 rounded cursor-pointer"
              >
                NEXT_512B
              </button>
            </div>
          </div>
          <CodeBlock title="Hex & ASCII view" value={hexDump} filename="hexdump.txt" />
        </div>
      )}

      {tab === 'batch' && (
        <div className="space-y-4">
          <div className="terminal-panel rounded-lg p-4 space-y-3 font-mono text-xs">
            <div className="text-[var(--accent-emerald)]">Batch rename &amp; download ZIP ({files.length} files)</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input value={renamePrefix} onChange={(e) => setRenamePrefix(e.target.value)} placeholder="Prefix" className="terminal-input px-2.5 py-1.5 rounded" />
              <input value={renameFind} onChange={(e) => setRenameFind(e.target.value)} placeholder="Find text" className="terminal-input px-2.5 py-1.5 rounded" />
              <input value={renameReplace} onChange={(e) => setRenameReplace(e.target.value)} placeholder="Replace with" className="terminal-input px-2.5 py-1.5 rounded" />
            </div>
            <button
              type="button"
              disabled={files.length === 0}
              onClick={async () => {
                const zip = new JSZip();
                const used = new Set<string>();
                files.forEach((f, idx) => {
                  const dot = f.name.lastIndexOf('.');
                  const stem = dot > 0 ? f.name.slice(0, dot) : f.name;
                  const ext = dot > 0 ? f.name.slice(dot) : '';
                  const nextStem = renameFind ? stem.split(renameFind).join(renameReplace) : stem;
                  let outName = `${renamePrefix}${String(idx + 1).padStart(2, '0')}_${nextStem}${ext}`;
                  let n = 2;
                  while (used.has(outName)) {
                    outName = `${renamePrefix}${String(idx + 1).padStart(2, '0')}_${nextStem}_${n}${ext}`;
                    n += 1;
                  }
                  used.add(outName);
                  zip.file(outName, f);
                });
                downloadBlob(await zip.generateAsync({ type: 'blob' }), 'renamed-files.zip');
              }}
              className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer"
            >
              Download renamed ZIP
            </button>
          </div>
          <CodeBlock title="Duplicate check" value={dupeReport} filename="batch-audit.txt" />
        </div>
      )}

      {tab === 'crypto' && (
        <div className="terminal-panel rounded-lg p-4 space-y-4 font-mono text-xs">
          <div>
            <label className="block text-[11px] text-[var(--text-secondary)] mb-1">PASSPHRASE (PBKDF2-SHA256 120k + AES-256-GCM)</label>
            <input
              type="password"
              value={cryptoPass}
              onChange={(e) => setCryptoPass(e.target.value)}
              placeholder="Enter secret passphrase..."
              className="terminal-input w-full px-3 py-2 rounded"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!primaryBytes || !cryptoPass}
              onClick={async () => {
                if (!primaryBytes) return;
                const enc = await encryptAesGcmBytes(primaryBytes, cryptoPass);
                downloadBytes(enc, `${files[0]?.name ?? 'file'}.a2aenc`);
                setStatus('Encrypted file to .a2aenc');
              }}
              className="terminal-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Encrypt file</span>
            </button>
            <button
              type="button"
              disabled={!primaryBytes || !cryptoPass}
              onClick={async () => {
                if (!primaryBytes) return;
                try {
                  const dec = await decryptAesGcmBytes(primaryBytes, cryptoPass);
                  const orig = files[0]?.name ?? 'decrypted';
                  const outName = orig === '.a2aenc' ? 'decrypted' : orig.replace(/\.a2aenc$/i, '') || 'decrypted';
                  downloadBytes(dec, outName);
                  setStatus('Decrypted file successfully.');
                } catch (err) {
                  setStatus(`Error: ${err instanceof Error && err.message ? err.message : 'Decryption failed — check passphrase or file.'}`);
                }
              }}
              className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Decrypt .a2aenc file</span>
            </button>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
            <div className="text-[var(--accent-amber)]">Text encryption (AES-256-GCM)</div>
            <textarea rows={3} value={cryptoPlainText} onChange={(e) => setCryptoPlainText(e.target.value)} className="terminal-input w-full p-2.5 rounded" />
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!cryptoPass}
                onClick={async () => {
                  try {
                    const enc = await encryptAesGcmBytes(new TextEncoder().encode(cryptoPlainText), cryptoPass);
                    setCryptoResultText(bytesToBase64(enc));
                  } catch (err) {
                    setCryptoResultText(`Error: ${err instanceof Error && err.message ? err.message : 'Encryption failed.'}`);
                  }
                }}
                className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer"
              >
                Encrypt text
              </button>
              <button
                type="button"
                disabled={!cryptoPass}
                onClick={async () => {
                  try {
                    const bin = Uint8Array.from(atob(cryptoPlainText.trim()), (c) => c.charCodeAt(0));
                    const dec = await decryptAesGcmBytes(bin, cryptoPass);
                    setCryptoResultText(new TextDecoder().decode(dec));
                  } catch {
                    setCryptoResultText('ERROR: Invalid ciphertext or passphrase.');
                  }
                }}
                className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer"
              >
                DECRYPT_BASE64_CIPHER
              </button>
            </div>
            {cryptoResultText && <CodeBlock title="Encrypted / decrypted output" value={cryptoResultText} filename="cipher.txt" />}
          </div>
        </div>
      )}

      {tab === 'dxf' && (
        <div className="terminal-panel rounded-lg p-4 space-y-3 font-mono text-xs">
          {!dxfData ? (
            <p className="text-[var(--text-muted)]">Drop an ASCII AutoCAD .dxf file (R12–2018) above or click LOAD_SAMPLE_CAD.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => setZoom((z) => Math.min(10, z * 1.25))} className="terminal-btn-secondary p-1.5 rounded cursor-pointer" title="Zoom In"><Plus className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => setZoom((z) => Math.max(0.2, z / 1.25))} className="terminal-btn-secondary p-1.5 rounded cursor-pointer" title="Zoom Out"><Minus className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="terminal-btn-secondary inline-flex items-center gap-1 px-2 py-1 rounded cursor-pointer"><RotateCcw className="w-3 h-3" /><span>Fit view</span></button>
                  <button type="button" onClick={() => setDxfDark((d) => !d)} className="terminal-btn-secondary px-2 py-1 rounded cursor-pointer">{dxfDark ? 'CAD_LIGHT' : 'CAD_DARK'}</button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={exportDxfSvg} className="terminal-btn-secondary px-2.5 py-1 rounded cursor-pointer">Export SVG</button>
                  <button type="button" onClick={() => dxfCanvasRef.current?.toBlob((b) => b && downloadBlob(b, 'cad-drawing.png'), 'image/png')} className="terminal-btn-secondary px-2.5 py-1 rounded cursor-pointer">Export PNG</button>
                  <button type="button" onClick={() => void exportDxfPdf()} className="terminal-btn-primary inline-flex items-center gap-1 px-3 py-1 rounded cursor-pointer"><Download className="w-3.5 h-3.5" /><span>Export PDF</span></button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[var(--text-muted)]">LAYERS ({dxfData.entities.length} entities):</span>
                {dxfData.layers.map((layer) => (
                  <label key={layer} className="inline-flex items-center gap-1.5 cursor-pointer px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                    <input
                      type="checkbox"
                      checked={!hiddenLayers.has(layer)}
                      onChange={() => {
                        setHiddenLayers((prev) => {
                          const next = new Set(prev);
                          if (next.has(layer)) next.delete(layer);
                          else next.add(layer);
                          return next;
                        });
                      }}
                    />
                    <span>{layer}</span>
                  </label>
                ))}
              </div>

              <canvas
                ref={dxfCanvasRef}
                onMouseDown={(e) => {
                  dragPanRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
                }}
                onMouseMove={(e) => {
                  if (!dragPanRef.current) return;
                  setPan({
                    x: dragPanRef.current.px + (e.clientX - dragPanRef.current.x),
                    y: dragPanRef.current.py + (e.clientY - dragPanRef.current.y),
                  });
                }}
                onMouseUp={() => {
                  dragPanRef.current = null;
                }}
                onMouseLeave={() => {
                  dragPanRef.current = null;
                }}
                className="w-full rounded border border-[var(--border-subtle)] cursor-grab active:cursor-grabbing"
              />
              <div className="text-[11px] text-[var(--text-muted)]">
                BOUNDS: X[{dxfData.bounds.minX.toFixed(2)}..{dxfData.bounds.maxX.toFixed(2)}] · Y[{dxfData.bounds.minY.toFixed(2)}..{dxfData.bounds.maxY.toFixed(2)}] · Drag to pan · Scroll to zoom
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
