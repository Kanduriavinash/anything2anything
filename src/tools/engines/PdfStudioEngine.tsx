import { useCallback, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { Download, Lock, Maximize2, Sparkles, Undo2 } from 'lucide-react';
import { CodeBlock } from '../../components/common/CodeBlock';
import { DropFileArea } from '../../components/common/DropFileArea';
import { downloadBlob, downloadBytes, formatBytes, loadImageFromFile, stripExt } from '../../utils/download';
import {
  createSamplePdfBytes,
  decryptAesGcmBytes,
  encryptAesGcmBytes,
  loadPdfJsDoc,
  pdfjsLib,
  renderPdfPageToCanvas,
  sanitizeForPdfFont,
  withPdfJsDoc,
} from '../../utils/pdfUtils';

type StudioGroup = 'annotate' | 'layout' | 'convert' | 'inspect' | 'create' | 'security';

function resolveGroup(mode: string): StudioGroup {
  if (
    ['watermark', 'page-numbers', 'header-footer', 'add-date', 'bates', 'sign', 'redact', 'flatten'].includes(mode)
  )
    return 'annotate';
  if (['n-up', 'booklet', 'crop', 'resize', 'margins', 'delete-blank'].includes(mode)) return 'layout';
  if (
    ['to-text', 'word-counter', 'to-html', 'to-markdown', 'to-excel', 'to-images', 'to-png', 'to-jpg', 'to-webp', 'screenshot', 'extract-images'].includes(mode)
  )
    return 'convert';
  if (
    ['compress', 'viewer', 'presentation', 'compare', 'inspector', 'remove-metadata', 'size-analyzer', 'structure', 'page-counter', 'dimensions', 'version', 'fonts', 'attachments', 'color-space'].includes(mode)
  )
    return 'inspect';
  if (['images-to-pdf', 'text-to-pdf', 'markdown-to-pdf', 'html-to-pdf', 'docx-help', 'pptx-help'].includes(mode))
    return 'create';
  if (['protect', 'unlock', 'change-password', 'restrict'].includes(mode)) return 'security';
  return 'annotate';
}

interface RedactRect {
  page: number;
  nx: number;
  ny: number;
  nw: number;
  nh: number;
}

export function PdfStudioEngine({ mode }: { mode: string }) {
  const [group, setGroup] = useState<StudioGroup>(() => resolveGroup(mode));
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfName, setPdfName] = useState('document.pdf');
  const [secondPdfBytes, setSecondPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  // Annotate / Stamp / Redact
  const [stampText, setStampText] = useState(
    mode === 'bates' ? 'EXH-' : mode === 'header-footer' ? 'Confidential Header' : 'CONFIDENTIAL'
  );
  const [stampMode, setStampMode] = useState<'watermark' | 'page-numbers' | 'header-footer' | 'bates' | 'date' | 'sign'>(
    mode === 'page-numbers'
      ? 'page-numbers'
      : mode === 'bates'
        ? 'bates'
        : mode === 'header-footer'
          ? 'header-footer'
          : mode === 'add-date'
            ? 'date'
            : mode === 'sign'
              ? 'sign'
              : 'watermark'
  );
  const [signText, setSignText] = useState('Signed Locally');
  const [redactRects, setRedactRects] = useState<RedactRect[]>([]);
  const [dragRect, setDragRect] = useState<{ sx: number; sy: number; cx: number; cy: number } | null>(null);

  // Layout
  const [nUpCount, setNUpCount] = useState<2 | 4>(2);
  const [cropPts, setCropPts] = useState(24);
  const [marginPts, setMarginPts] = useState(36);
  const [targetPaper, setTargetPaper] = useState<'a4' | 'letter'>('a4');

  // Convert / Compress / Inspect
  const [extractedText, setExtractedText] = useState('');
  const [inspectReport, setInspectReport] = useState('');
  const [compressMode, setCompressMode] = useState<'lossless' | 'raster'>('lossless');
  const [rasterDpiQuality, setRasterDpiQuality] = useState(72);
  const [imageExportFmt, setImageExportFmt] = useState<'image/png' | 'image/jpeg' | 'image/webp'>(
    mode === 'to-jpg' ? 'image/jpeg' : mode === 'to-webp' ? 'image/webp' : 'image/png'
  );

  // Create from Text/MD/HTML/Images/DOCX
  const [docSourceText, setDocSourceText] = useState(
    '# Local PDF Report\n\nGenerated 100% inside the browser with **anything2anything**.\n\n- Zero file uploads\n- Clean multi-page wrapping'
  );
  const [sourceImages, setSourceImages] = useState<File[]>([]);

  // AES Container fallback for protect/unlock
  const [aesPassword, setAesPassword] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const compareCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setGroup(resolveGroup(mode));
  }, [mode]);

  const loadPrimaryPdf = useCallback(async (bytes: Uint8Array, name: string) => {
    setBusy(true);
    try {
      const doc = await PDFDocument.load(bytes);
      const count = doc.getPageCount();
      setPdfBytes(bytes);
      setPdfName(name);
      setPageCount(count);
      setCurrentPage(1);
      setRedactRects([]);
      setStatus(`Loaded ${name} (${count} pages, ${formatBytes(bytes.byteLength)})`);

      // Populate inspector details & extracted text
      const pdfjsDoc = await loadPdfJsDoc(bytes);
      const meta = await pdfjsDoc.getMetadata().catch(() => null);
      const headerVer = new TextDecoder().decode(bytes.slice(0, 12)).trim();
      const dims: string[] = [];
      const fontSet = new Set<string>();
      const textPages: string[] = [];

      for (let i = 1; i <= count; i += 1) {
        const p = await pdfjsDoc.getPage(i);
        const vp = p.getViewport({ scale: 1 });
        dims.push(`Page ${i}: ${vp.width.toFixed(1)} × ${vp.height.toFixed(1)} pt (${(vp.width / 72).toFixed(2)}" × ${(vp.height / 72).toFixed(2)}")`);
        const tc = await p.getTextContent();
        const pageStrings: string[] = [];
        for (const item of tc.items) {
          if ('str' in item) {
            pageStrings.push(item.str);
            if (item.fontName) fontSet.add(item.fontName);
          }
        }
        textPages.push(`--- Page ${i} ---\n${pageStrings.join(' ')}`);
      }
      await pdfjsDoc.cleanup();

      const fullTxt = textPages.join('\n\n');
      setExtractedText(fullTxt);
      const words = fullTxt.trim() ? fullTxt.trim().split(/\s+/).length : 0;
      const report = [
        `FILE: ${name}`,
        `SIZE: ${formatBytes(bytes.byteLength)} (${bytes.byteLength} bytes)`,
        `PDF_HEADER: ${headerVer}`,
        `PAGES: ${count}`,
        `WORD_COUNT: ${words} words / ${fullTxt.length} chars`,
        `TITLE: ${doc.getTitle() ?? '(none)'}`,
        `AUTHOR: ${doc.getAuthor() ?? '(none)'}`,
        `CREATOR: ${doc.getCreator() ?? '(none)'}`,
        `PRODUCER: ${doc.getProducer() ?? '(none)'}`,
        `METADATA_OBJ: ${JSON.stringify(meta?.info ?? {}, null, 2)}`,
        `FONTS_DETECTED: ${Array.from(fontSet).join(', ') || '(standard/outline)'}`,
        `DIMENSIONS:\n  ${dims.join('\n  ')}`,
      ].join('\n');
      setInspectReport(report);
    } catch (err) {
      setStatus(`ERROR: ${err instanceof Error ? err.message : 'Unable to parse PDF'}`);
    } finally {
      setBusy(false);
    }
  }, []);

  const handleDrop = useCallback(
    async (incoming: File[]) => {
      const f = incoming[0];
      if (!f) return;
      if (f.name.endsWith('.a2aenc')) {
        setPdfBytes(new Uint8Array(await f.arrayBuffer()));
        setPdfName(f.name);
        setGroup('security');
        setStatus(`Loaded encrypted container ${f.name}. Enter password below to decrypt.`);
        return;
      }
      if (f.type.startsWith('image/')) {
        setSourceImages(incoming);
        setGroup('create');
        return;
      }
      const lowerName = f.name.toLowerCase();
      if (lowerName.endsWith('.docx') || lowerName.endsWith('.pptx')) {
        try {
          const zip = await JSZip.loadAsync(await f.arrayBuffer());
          const texts: string[] = [];
          const isSlide = (k: string) => /^ppt\/slides\/slide\d+\.xml$/i.test(k);
          const isDoc = (k: string) => /^word\/document\.xml$/i.test(k);
          const entries = Object.keys(zip.files)
            .filter((k) => (lowerName.endsWith('.pptx') ? isSlide(k) : isDoc(k)))
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
          const decodeXml = (s: string) =>
            s
              .replace(/&amp;/g, '&')
              .replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>')
              .replace(/&quot;/g, '"')
              .replace(/&apos;/g, "'");
          for (const k of entries) {
            const xml = await zip.files[k].async('string');
            const stripped = decodeXml(xml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
            if (stripped) texts.push(stripped);
          }
          setDocSourceText(texts.join('\n\n'));
          setGroup('create');
          setStatus(`Extracted text locally from ${f.name}. Click Generate Text PDF below.`);
        } catch (err) {
          setStatus(`Could not read ${f.name}: ${err instanceof Error ? err.message : 'Invalid archive'}`);
        }
        return;
      }
      await loadPrimaryPdf(new Uint8Array(await f.arrayBuffer()), f.name);
    },
    [loadPrimaryPdf]
  );

  // Offscreen clean page bitmap cache prevents PDF.js reload & concurrent render crashes during drag
  const basePageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [renderedPageTick, setRenderedPageTick] = useState(0);

  // Render active page bitmap only when document or page changes
  useEffect(() => {
    if (!pdfBytes || pageCount === 0) return;
    let cancelled = false;
    void (async () => {
      try {
        await withPdfJsDoc(pdfBytes, async (pdfjsDoc) => {
          if (cancelled) return;
          const off = basePageCanvasRef.current ?? document.createElement('canvas');
          basePageCanvasRef.current = off;
          await renderPdfPageToCanvas(pdfjsDoc, currentPage, off, 1.35);
        });
        if (!cancelled) setRenderedPageTick((t) => t + 1);
      } catch {
        // ignore aborted/corrupt preview render
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfBytes, pageCount, currentPage, group]);

  // Composite redaction boxes & live drag rect synchronously over cached page bitmap
  useEffect(() => {
    const canvas = canvasRef.current;
    const base = basePageCanvasRef.current;
    if (!canvas || !base || base.width === 0) return;
    if (canvas.width !== base.width) canvas.width = base.width;
    if (canvas.height !== base.height) canvas.height = base.height;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0);

    ctx.fillStyle = '#000000';
    redactRects
      .filter((r) => r.page === currentPage)
      .forEach((r) => {
        ctx.fillRect(r.nx * canvas.width, r.ny * canvas.height, r.nw * canvas.width, r.nh * canvas.height);
      });
    if (dragRect) {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(
        Math.min(dragRect.sx, dragRect.cx) * canvas.width,
        Math.min(dragRect.sy, dragRect.cy) * canvas.height,
        Math.abs(dragRect.cx - dragRect.sx) * canvas.width,
        Math.abs(dragRect.cy - dragRect.sy) * canvas.height
      );
      ctx.setLineDash([]);
    }
  }, [renderedPageTick, currentPage, redactRects, dragRect, group]);

  // Render comparison second PDF if loaded
  useEffect(() => {
    const c = compareCanvasRef.current;
    if (!c || !secondPdfBytes) return;
    let cancelled = false;
    void (async () => {
      try {
        await withPdfJsDoc(secondPdfBytes, async (doc) => {
          if (cancelled) return;
          if (currentPage <= doc.numPages) {
            await renderPdfPageToCanvas(doc, currentPage, c, 1.35);
          } else {
            const ctx = c.getContext('2d');
            ctx?.clearRect(0, 0, c.width, c.height);
          }
        });
      } catch {
        // ignore cancelled compare render
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [secondPdfBytes, currentPage]);

  const runAnnotateStamp = async () => {
    if (!pdfBytes) return;
    const doc = await PDFDocument.load(pdfBytes);
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const pages = doc.getPages();
    const today = new Date().toISOString().slice(0, 10);

    pages.forEach((page, i) => {
      const { width, height } = page.getSize();
      if (stampMode === 'watermark') {
        page.drawText(stampText, {
          x: width * 0.2,
          y: height * 0.45,
          size: 42,
          font,
          color: rgb(0.85, 0.2, 0.2),
          opacity: 0.28,
          rotate: degrees(35),
        });
      } else if (stampMode === 'page-numbers') {
        page.drawText(`Page ${i + 1} of ${pages.length}`, {
          x: width / 2 - 36,
          y: 24,
          size: 10,
          font,
          color: rgb(0.25, 0.3, 0.35),
        });
      } else if (stampMode === 'header-footer') {
        page.drawText(stampText, { x: 40, y: height - 28, size: 10, font, color: rgb(0.2, 0.25, 0.3) });
        page.drawText(`Page ${i + 1}`, { x: width - 80, y: 24, size: 10, font, color: rgb(0.2, 0.25, 0.3) });
      } else if (stampMode === 'bates') {
        page.drawText(`${stampText}${String(i + 1).padStart(4, '0')}`, {
          x: width - 130,
          y: 22,
          size: 11,
          font,
          color: rgb(0.1, 0.1, 0.1),
        });
      } else if (stampMode === 'date') {
        page.drawText(`DATE: ${today}`, { x: 40, y: 24, size: 10, font, color: rgb(0.2, 0.25, 0.3) });
      } else if (stampMode === 'sign' && i === currentPage - 1) {
        page.drawRectangle({
          x: 48,
          y: 52,
          width: 220,
          height: 44,
          borderColor: rgb(0.06, 0.72, 0.5),
          borderWidth: 1.5,
          color: rgb(0.95, 0.99, 0.97),
        });
        page.drawText(signText, { x: 60, y: 72, size: 14, font, color: rgb(0.05, 0.2, 0.15) });
        page.drawText(`Signed ${today}`, { x: 60, y: 58, size: 8, font, color: rgb(0.35, 0.45, 0.4) });
      }
    });

    const out = await doc.save();
    downloadBytes(out, `${stripExt(pdfName)}-${stampMode}.pdf`, 'application/pdf');
    setStatus(`Applied ${stampMode} & exported PDF (${formatBytes(out.byteLength)}).`);
  };

  const runIrreversibleRedactOrFlatten = async (flattenOnly: boolean) => {
    if (!pdfBytes) return;
    setBusy(true);
    try {
      const pdfjsDoc = await loadPdfJsDoc(pdfBytes);
      const outDoc = await PDFDocument.create();
      const c = document.createElement('canvas');
      for (let p = 1; p <= pdfjsDoc.numPages; p += 1) {
        await renderPdfPageToCanvas(pdfjsDoc, p, c, 2.0);
        const ctx = c.getContext('2d')!;
        if (!flattenOnly) {
          ctx.fillStyle = '#000000';
          redactRects
            .filter((r) => r.page === p)
            .forEach((r) => {
              ctx.fillRect(r.nx * c.width, r.ny * c.height, r.nw * c.width, r.nh * c.height);
            });
        }
        const jpgBlob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/jpeg', 0.92));
        const jpgImg = await outDoc.embedJpg(await jpgBlob.arrayBuffer());
        const page = outDoc.addPage([c.width / 2, c.height / 2]);
        page.drawImage(jpgImg, { x: 0, y: 0, width: c.width / 2, height: c.height / 2 });
      }
      await pdfjsDoc.cleanup();
      const out = await outDoc.save();
      downloadBytes(out, `${stripExt(pdfName)}-${flattenOnly ? 'flattened' : 'redacted'}.pdf`, 'application/pdf');
      setStatus(`${flattenOnly ? 'Flattened' : 'Irreversibly redacted'} ${pdfjsDoc.numPages} pages.`);
    } finally {
      setBusy(false);
    }
  };

  const runLayoutOp = async (op: 'n-up' | 'booklet' | 'crop' | 'resize' | 'margins' | 'delete-blank') => {
    if (!pdfBytes) return;
    setBusy(true);
    try {
      const src = await PDFDocument.load(pdfBytes);
      const out = await PDFDocument.create();
      let customNote = '';

      if (op === 'n-up') {
        const embedded = await out.embedPages(src.getPages());
        const cols = 2;
        const rows = nUpCount === 4 ? 2 : 1;
        const pageW = 841.89;
        const pageH = 595.28;
        for (let i = 0; i < embedded.length; i += nUpCount) {
          const sheet = out.addPage([pageW, pageH]);
          const cellW = pageW / cols;
          const cellH = pageH / rows;
          for (let j = 0; j < nUpCount && i + j < embedded.length; j += 1) {
            const ep = embedded[i + j];
            const scale = Math.min((cellW - 20) / ep.width, (cellH - 20) / ep.height);
            const col = j % cols;
            const row = Math.floor(j / cols);
            sheet.drawPage(ep, {
              x: col * cellW + 10,
              y: pageH - (row + 1) * cellH + 10,
              width: ep.width * scale,
              height: ep.height * scale,
            });
          }
        }
      } else if (op === 'booklet') {
        const count = src.getPageCount();
        const padded = Math.ceil(count / 4) * 4;
        const order: number[] = [];
        for (let i = 0; i < padded / 2; i += 1) {
          if (i % 2 === 0) order.push(padded - i, i + 1);
          else order.push(i + 1, padded - i);
        }
        for (const pNum of order) {
          if (pNum <= count) {
            const [cp] = await out.copyPages(src, [pNum - 1]);
            out.addPage(cp);
          } else {
            out.addPage([595.28, 841.89]);
          }
        }
      } else if (op === 'delete-blank') {
        const res = await withPdfJsDoc(pdfBytes, async (pdfjsDoc) => {
          const c = document.createElement('canvas');
          let kept = 0;
          for (let p = 1; p <= pdfjsDoc.numPages; p += 1) {
            await renderPdfPageToCanvas(pdfjsDoc, p, c, 0.4);
            const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
            let darkPixels = 0;
            for (let k = 0; k < d.length; k += 16) {
              if (d[k] < 245 || d[k + 1] < 245 || d[k + 2] < 245) darkPixels += 1;
            }
            if (darkPixels > 12) {
              const [cp] = await out.copyPages(src, [p - 1]);
              out.addPage(cp);
              kept += 1;
            }
          }
          return { total: pdfjsDoc.numPages, kept };
        });
        if (res.kept === 0) {
          setStatus('Every page appeared blank — cancelled export to avoid creating an empty PDF.');
          return;
        }
        customNote = `Removed ${res.total - res.kept} blank page(s) (kept ${res.kept}). `;
      } else if (op === 'crop') {
        const safeCrop = Math.max(0, Number(cropPts) || 0);
        for (let i = 0; i < src.getPageCount(); i += 1) {
          const [cp] = await out.copyPages(src, [i]);
          const mb = cp.getMediaBox();
          const cx = Math.min(safeCrop, Math.max(0, (mb.width - 50) / 2));
          const cy = Math.min(safeCrop, Math.max(0, (mb.height - 50) / 2));
          cp.setCropBox(mb.x + cx, mb.y + cy, Math.max(50, mb.width - cx * 2), Math.max(50, mb.height - cy * 2));
          out.addPage(cp);
        }
      } else {
        const targetSize: [number, number] = targetPaper === 'a4' ? [595.28, 841.89] : [612, 792];
        const safeMargin = Math.max(0, Number(marginPts) || 0);
        const embedded = await out.embedPages(src.getPages());
        for (let i = 0; i < src.getPageCount(); i += 1) {
          const ep = embedded[i];
          if (op === 'margins') {
            const sheet = out.addPage([ep.width + safeMargin * 2, ep.height + safeMargin * 2]);
            sheet.drawPage(ep, { x: safeMargin, y: safeMargin, width: ep.width, height: ep.height });
          } else {
            const sheet = out.addPage(targetSize);
            const scale = Math.min(targetSize[0] / ep.width, targetSize[1] / ep.height);
            sheet.drawPage(ep, {
              x: (targetSize[0] - ep.width * scale) / 2,
              y: (targetSize[1] - ep.height * scale) / 2,
              width: ep.width * scale,
              height: ep.height * scale,
            });
          }
        }
      }

      const bytes = await out.save();
      downloadBytes(bytes, `${stripExt(pdfName)}-${op}.pdf`, 'application/pdf');
      setStatus(`${customNote}Completed ${op} → ${formatBytes(bytes.byteLength)}`);
    } catch (err) {
      setStatus(`Error during ${op}: ${err instanceof Error ? err.message : 'Unable to process PDF'}`);
    } finally {
      setBusy(false);
    }
  };

  const renderPagesToImagesZip = async () => {
    if (!pdfBytes) return;
    setBusy(true);
    try {
      const ext = imageExportFmt === 'image/png' ? 'png' : imageExportFmt === 'image/jpeg' ? 'jpg' : 'webp';
      const zip = new JSZip();
      await withPdfJsDoc(pdfBytes, async (pdfjsDoc) => {
        const c = document.createElement('canvas');
        for (let p = 1; p <= pdfjsDoc.numPages; p += 1) {
          await renderPdfPageToCanvas(pdfjsDoc, p, c, 2.0);
          const blob = await new Promise<Blob | null>((r) => c.toBlob(r, imageExportFmt, 0.9));
          if (!blob) throw new Error('Canvas image encoding failed.');
          zip.file(`page-${String(p).padStart(3, '0')}.${ext}`, blob);
        }
      });
      downloadBlob(await zip.generateAsync({ type: 'blob' }), `${stripExt(pdfName)}-pages.zip`);
      setStatus(`Rendered ${pageCount} pages to ${ext.toUpperCase()} ZIP.`);
    } catch (err) {
      setStatus(`Error exporting images: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setBusy(false);
    }
  };

  const extractEmbeddedPdfImages = async () => {
    if (!pdfBytes) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      let found = 0;
      await withPdfJsDoc(pdfBytes, async (pdfjsDoc) => {
        for (let p = 1; p <= pdfjsDoc.numPages; p += 1) {
          const page = await pdfjsDoc.getPage(p);
          const ops = await page.getOperatorList();
          for (let i = 0; i < ops.fnArray.length; i += 1) {
            if (ops.fnArray[i] === pdfjsLib.OPS.paintImageXObject) {
              const imgName = ops.argsArray[i][0];
              try {
                const imgObj = await new Promise<{
                  width?: number;
                  height?: number;
                  data?: Uint8ClampedArray;
                  bitmap?: ImageBitmap;
                } | null>((resolve) => {
                  const timer = setTimeout(() => resolve(null), 1500);
                  try {
                    page.objs.get(imgName, (obj: unknown) => {
                      clearTimeout(timer);
                      resolve((obj as {
                        width?: number;
                        height?: number;
                        data?: Uint8ClampedArray;
                        bitmap?: ImageBitmap;
                      }) ?? null);
                    });
                  } catch {
                    clearTimeout(timer);
                    resolve(null);
                  }
                });
                if (imgObj && imgObj.width && imgObj.height) {
                  const c = document.createElement('canvas');
                  c.width = imgObj.width;
                  c.height = imgObj.height;
                  const ctx = c.getContext('2d')!;
                  if (imgObj.bitmap) {
                    ctx.drawImage(imgObj.bitmap, 0, 0);
                  } else if (imgObj.data) {
                    const pxCount = imgObj.width * imgObj.height;
                    const rgba = new Uint8ClampedArray(pxCount * 4);
                    if (imgObj.data.length === rgba.length) {
                      rgba.set(imgObj.data);
                    } else if (imgObj.data.length === pxCount * 3) {
                      for (let j = 0, k = 0; j < imgObj.data.length; j += 3, k += 4) {
                        rgba[k] = imgObj.data[j];
                        rgba[k + 1] = imgObj.data[j + 1];
                        rgba[k + 2] = imgObj.data[j + 2];
                        rgba[k + 3] = 255;
                      }
                    } else if (imgObj.data.length === pxCount) {
                      for (let j = 0, k = 0; j < imgObj.data.length; j += 1, k += 4) {
                        const g = imgObj.data[j];
                        rgba[k] = g;
                        rgba[k + 1] = g;
                        rgba[k + 2] = g;
                        rgba[k + 3] = 255;
                      }
                    } else {
                      continue;
                    }
                    ctx.putImageData(new ImageData(rgba, imgObj.width, imgObj.height), 0, 0);
                  } else {
                    continue;
                  }
                  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
                  if (!blob) continue;
                  found += 1;
                  zip.file(`p${p}-img-${found}.png`, blob);
                }
              } catch {
                // skip unsupported image stream
              }
            }
          }
        }
      });
      if (found === 0) {
        setStatus('No raster XObject images found inside this PDF (vector-only or inline text).');
      } else {
        downloadBlob(await zip.generateAsync({ type: 'blob' }), `${stripExt(pdfName)}-extracted-images.zip`);
        setStatus(`Extracted ${found} embedded image(s) to ZIP.`);
      }
    } catch (err) {
      setStatus(`Error extracting images: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setBusy(false);
    }
  };

  const runCompressOrScrub = async () => {
    if (!pdfBytes) return;
    setBusy(true);
    try {
      if (compressMode === 'lossless') {
        const doc = await PDFDocument.load(pdfBytes);
        doc.setTitle('');
        doc.setAuthor('');
        doc.setSubject('');
        doc.setKeywords([]);
        doc.setProducer('anything2anything');
        doc.setCreator('anything2anything');
        const out = await doc.save({ useObjectStreams: true });
        downloadBytes(out, `${stripExt(pdfName)}-clean.pdf`, 'application/pdf');
        setStatus(`Clean re-save: ${formatBytes(pdfBytes.byteLength)} → ${formatBytes(out.byteLength)}`);
      } else {
        const outDoc = await PDFDocument.create();
        await withPdfJsDoc(pdfBytes, async (pdfjsDoc) => {
          const c = document.createElement('canvas');
          for (let p = 1; p <= pdfjsDoc.numPages; p += 1) {
            await renderPdfPageToCanvas(pdfjsDoc, p, c, 1.35);
            const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', rasterDpiQuality / 100));
            if (!blob) throw new Error('JPEG encoding failed.');
            const jpg = await outDoc.embedJpg(await blob.arrayBuffer());
            const page = outDoc.addPage([c.width * 0.74, c.height * 0.74]);
            page.drawImage(jpg, { x: 0, y: 0, width: c.width * 0.74, height: c.height * 0.74 });
          }
        });
        const out = await outDoc.save();
        downloadBytes(out, `${stripExt(pdfName)}-compressed.pdf`, 'application/pdf');
        setStatus(`Raster compressed: ${formatBytes(pdfBytes.byteLength)} → ${formatBytes(out.byteLength)}`);
      }
    } catch (err) {
      setStatus(`Error compressing PDF: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setBusy(false);
    }
  };

  const generatePdfFromText = async () => {
    try {
      const doc = await PDFDocument.create();
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const plain = docSourceText.replace(/<[^>]+>/g, '');
      const { safe, replaced } = sanitizeForPdfFont(plain, font);
      const lines = safe.split('\n');
      let page = doc.addPage([595.28, 841.89]);
      let y = 795;

      for (const rawLine of lines) {
        const wrapped = rawLine.match(/.{1,82}(\s|$)|.{1,82}/g) ?? [''];
        for (const line of wrapped) {
          if (y < 48) {
            page = doc.addPage([595.28, 841.89]);
            y = 795;
          }
          page.drawText(line.trimEnd(), { x: 48, y, size: 11, font, color: rgb(0.08, 0.1, 0.14) });
          y -= 17;
        }
      }
      const bytes = await doc.save();
      downloadBytes(bytes, 'generated-document.pdf', 'application/pdf');
      setStatus(
        `Generated PDF (${doc.getPageCount()} pages, ${formatBytes(bytes.byteLength)})${
          replaced > 0 ? ` · ${replaced} unsupported character(s) replaced with "?"` : ''
        }`
      );
    } catch (err) {
      setStatus(`Error generating PDF: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const generatePdfFromImages = async () => {
    if (sourceImages.length === 0) return;
    try {
      const doc = await PDFDocument.create();
      for (const f of sourceImages) {
        const img = await loadImageFromFile(f);
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext('2d')!;
        // Fill white behind transparent PNG/WebP before JPEG encoding
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0);
        const jpgBlob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.92));
        if (!jpgBlob) throw new Error(`Failed encoding ${f.name}`);
        const embedded = await doc.embedJpg(await jpgBlob.arrayBuffer());
        const page = doc.addPage([img.naturalWidth, img.naturalHeight]);
        page.drawImage(embedded, { x: 0, y: 0, width: img.naturalWidth, height: img.naturalHeight });
      }
      const bytes = await doc.save();
      downloadBytes(bytes, 'images-to-pdf.pdf', 'application/pdf');
      setStatus(`Built ${sourceImages.length}-page PDF (${formatBytes(bytes.byteLength)})`);
    } catch (err) {
      setStatus(`Error building PDF from images: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const toNormPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      nx: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      ny: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  return (
    <div className="space-y-4">
      {/* Studio Group Tabs */}
      <div className="flex flex-wrap gap-1.5 p-2 terminal-panel rounded-lg font-mono text-[11px]">
        {(
          [
            ['annotate', 'Annotate / Redact / Sign'],
            ['layout', 'N-Up / Booklet / Crop / Resize'],
            ['convert', 'Extract Text / Render Images'],
            ['inspect', 'Inspect / Compress / Compare'],
            ['create', 'Images / Text / MD → PDF'],
            ['security', 'PDF Security & AES Container'],
          ] as Array<[StudioGroup, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setGroup(id)}
            className={`px-2.5 py-1 rounded border cursor-pointer transition ${
              group === id
                ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <DropFileArea
        accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.pptx,.a2aenc,application/pdf,image/*"
        multiple={group === 'create'}
        label="Drop a PDF (or images / DOCX / .a2aenc container) to start"
        onFiles={(f) => void handleDrop(f)}
      >
        <button
          type="button"
          onClick={async () => {
            const bytes = await createSamplePdfBytes('Sample Studio PDF', 3);
            await loadPrimaryPdf(bytes, 'sample-3-pages.pdf');
          }}
          className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
          <span>Try sample PDF</span>
        </button>
      </DropFileArea>

      {status && (
        <div className="p-2.5 rounded border border-[var(--accent-emerald)] bg-[var(--accent-emerald-dim)] font-mono text-xs text-[var(--accent-emerald-bright)]">
          {status}
        </div>
      )}

      {/* Group 1: Annotate / Redact */}
      {group === 'annotate' && pdfBytes && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 terminal-panel rounded-lg p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)] font-mono text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="terminal-btn-secondary px-2 py-1 rounded cursor-pointer"
                >
                  PREV
                </button>
                <span>
                  PAGE {currentPage} / {pageCount}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= pageCount}
                  onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
                  className="terminal-btn-secondary px-2 py-1 rounded cursor-pointer"
                >
                  NEXT
                </button>
              </div>
              <span className="text-[11px] text-[var(--accent-amber)]">
                Drag directly on page to add Redact boxes ({redactRects.length})
              </span>
            </div>

            <div className="bg-[var(--bg-input)] rounded border border-[var(--border-subtle)] p-2 flex items-start justify-center overflow-auto max-h-[62vh]">
              <canvas
                ref={canvasRef}
                onMouseDown={(e) => {
                  const pt = toNormPoint(e);
                  setDragRect({ sx: pt.nx, sy: pt.ny, cx: pt.nx, cy: pt.ny });
                }}
                onMouseMove={(e) => {
                  if (!dragRect) return;
                  const pt = toNormPoint(e);
                  setDragRect({ ...dragRect, cx: pt.nx, cy: pt.ny });
                }}
                onMouseUp={() => {
                  if (!dragRect) return;
                  const nx = Math.min(dragRect.sx, dragRect.cx);
                  const ny = Math.min(dragRect.sy, dragRect.cy);
                  const nw = Math.abs(dragRect.cx - dragRect.sx);
                  const nh = Math.abs(dragRect.cy - dragRect.sy);
                  if (nw > 0.01 && nh > 0.01) {
                    setRedactRects((prev) => [...prev, { page: currentPage, nx, ny, nw, nh }]);
                  }
                  setDragRect(null);
                }}
                className="w-auto h-auto max-w-full max-h-[58vh] object-contain cursor-crosshair shadow-lg"
              />
            </div>
          </div>

          <div className="lg:col-span-4 terminal-panel rounded-lg p-4 space-y-4 font-mono text-xs">
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Stamp type</label>
              <select
                value={stampMode}
                onChange={(e) => setStampMode(e.target.value as typeof stampMode)}
                className="terminal-input w-full px-2.5 py-2 rounded"
              >
                <option value="watermark">Diagonal Watermark</option>
                <option value="page-numbers">Page Numbers (Page X of Y)</option>
                <option value="header-footer">Header &amp; Footer</option>
                <option value="bates">Legal Bates Numbering</option>
                <option value="date">Date Stamp</option>
                <option value="sign">Signature Box Stamp</option>
              </select>
            </div>
            {(stampMode === 'watermark' || stampMode === 'header-footer' || stampMode === 'bates') && (
              <input
                type="text"
                value={stampText}
                onChange={(e) => setStampText(e.target.value)}
                placeholder="Stamp or Bates prefix"
                className="terminal-input w-full px-2.5 py-1.5 rounded"
              />
            )}
            {stampMode === 'sign' && (
              <input
                type="text"
                value={signText}
                onChange={(e) => setSignText(e.target.value)}
                placeholder="Typed signature name"
                className="terminal-input w-full px-2.5 py-1.5 rounded"
              />
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAnnotateStamp()}
              className="terminal-btn-primary w-full py-2 rounded cursor-pointer"
            >
              APPLY_STAMP_&_DOWNLOAD_PDF
            </button>

            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <div className="text-[11px] text-[var(--accent-amber)]">RASTER REDACT &amp; FLATTEN</div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={redactRects.length === 0}
                  onClick={() => setRedactRects((r) => r.slice(0, -1))}
                  className="terminal-btn-secondary flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Undo box</span>
                </button>
                <button
                  type="button"
                  disabled={busy || redactRects.length === 0}
                  onClick={() => void runIrreversibleRedactOrFlatten(false)}
                  className="terminal-btn-amber flex-1 py-1.5 rounded cursor-pointer"
                >
                  BURN_REDACT_PDF
                </button>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runIrreversibleRedactOrFlatten(true)}
                className="terminal-btn-secondary w-full py-1.5 rounded cursor-pointer"
              >
                FLATTEN_ALL_PAGES_TO_RASTER_PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Group 2: Layout */}
      {group === 'layout' && pdfBytes && (
        <div className="terminal-panel rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
          <div className="terminal-elevated p-3 rounded space-y-2">
            <div className="text-[var(--accent-emerald)]">N-UP &amp; BOOKLET IMPOSITION</div>
            <select
              value={nUpCount}
              onChange={(e) => setNUpCount(Number(e.target.value) as 2 | 4)}
              className="terminal-input w-full px-2 py-1.5 rounded"
            >
              <option value={2}>2-Up Landscape</option>
              <option value={4}>4-Up Grid Sheet</option>
            </select>
            <button type="button" onClick={() => void runLayoutOp('n-up')} className="terminal-btn-primary w-full py-1.5 rounded cursor-pointer">
              EXPORT_{nUpCount}_UP_PDF
            </button>
            <button type="button" onClick={() => void runLayoutOp('booklet')} className="terminal-btn-secondary w-full py-1.5 rounded cursor-pointer">
              BOOKLET_ORDER_PDF
            </button>
          </div>

          <div className="terminal-elevated p-3 rounded space-y-2">
            <div className="text-[var(--accent-emerald)]">CROP &amp; ADD MARGINS</div>
            <label className="block">POINTS ({cropPts} pt): <input type="number" value={cropPts} onChange={(e) => setCropPts(Number(e.target.value))} className="terminal-input w-20 px-2 py-1 rounded ml-2" /></label>
            <button type="button" onClick={() => void runLayoutOp('crop')} className="terminal-btn-secondary w-full py-1.5 rounded cursor-pointer">
              CROP_PAGES_PDF
            </button>
            <label className="block">MARGIN ({marginPts} pt): <input type="number" value={marginPts} onChange={(e) => setMarginPts(Number(e.target.value))} className="terminal-input w-20 px-2 py-1 rounded ml-2" /></label>
            <button type="button" onClick={() => void runLayoutOp('margins')} className="terminal-btn-secondary w-full py-1.5 rounded cursor-pointer">
              EXPAND_MARGINS_PDF
            </button>
          </div>

          <div className="terminal-elevated p-3 rounded space-y-2">
            <div className="text-[var(--accent-emerald)]">RESIZE &amp; BLANK CLEANER</div>
            <select value={targetPaper} onChange={(e) => setTargetPaper(e.target.value as 'a4' | 'letter')} className="terminal-input w-full px-2 py-1.5 rounded">
              <option value="a4">A4 (595 × 842 pt)</option>
              <option value="letter">US Letter (612 × 792 pt)</option>
            </select>
            <button type="button" onClick={() => void runLayoutOp('resize')} className="terminal-btn-secondary w-full py-1.5 rounded cursor-pointer">
              RESIZE_TO_{targetPaper.toUpperCase()}
            </button>
            <button type="button" onClick={() => void runLayoutOp('delete-blank')} className="terminal-btn-amber w-full py-1.5 rounded cursor-pointer">
              DELETE_BLANK_PAGES
            </button>
          </div>
        </div>
      )}

      {/* Group 3: Convert / Extract */}
      {group === 'convert' && pdfBytes && (
        <div className="space-y-4">
          <div className="terminal-panel rounded-lg p-4 flex flex-wrap items-center gap-3 font-mono text-xs">
            <select value={imageExportFmt} onChange={(e) => setImageExportFmt(e.target.value as typeof imageExportFmt)} className="terminal-input px-2.5 py-1.5 rounded">
              <option value="image/png">PNG (Lossless)</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/webp">WebP</option>
            </select>
            <button type="button" disabled={busy} onClick={() => void renderPagesToImagesZip()} className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer">
              RENDER_ALL_PAGES_TO_IMAGES_ZIP
            </button>
            <button type="button" disabled={busy} onClick={() => void extractEmbeddedPdfImages()} className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer">
              EXTRACT_EMBEDDED_IMAGES_ZIP
            </button>
            <button
              type="button"
              onClick={() => {
                const csv = extractedText
                  .split('\n')
                  .map((line) => `"${line.replace(/"/g, '""').replace(/\s{2,}/g, '","')}"`)
                  .join('\n');
                downloadBlob(new Blob([csv], { type: 'text/csv' }), `${stripExt(pdfName)}.csv`);
              }}
              className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer"
            >
              EXPORT_TEXT_CSV (EXCEL)
            </button>
            <button
              type="button"
              onClick={() => {
                const escHtml = (s: string) =>
                  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                const html = `<article>\n${extractedText
                  .split(/(?:^|\n)--- Page (\d+) ---\n/)
                  .map((block, i) => {
                    if (!block) return '';
                    return i % 2 === 1 ? `  <h2>Page ${block}</h2>` : `  <p>${escHtml(block.trim())}</p>`;
                  })
                  .filter(Boolean)
                  .join('\n')}\n</article>`;
                downloadBlob(new Blob([html], { type: 'text/html' }), `${stripExt(pdfName)}.html`);
              }}
              className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer"
            >
              Export HTML
            </button>
            <button
              type="button"
              onClick={() => {
                const md = extractedText.replace(/--- Page (\d+) ---/g, '## Page $1');
                downloadBlob(new Blob([md], { type: 'text/markdown' }), `${stripExt(pdfName)}.md`);
              }}
              className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer"
            >
              Export Markdown
            </button>
          </div>
          <CodeBlock
            title={mode === 'to-html' ? 'Extracted PDF HTML' : mode === 'to-markdown' ? 'Extracted PDF Markdown' : 'Extracted PDF text'}
            value={
              mode === 'to-html'
                ? `<article>\n${extractedText
                    .split(/(?:^|\n)--- Page (\d+) ---\n/)
                    .map((block, i) => {
                      if (!block) return '';
                      const esc = block.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                      return i % 2 === 1 ? `  <h2>Page ${block}</h2>` : `  <p>${esc}</p>`;
                    })
                    .filter(Boolean)
                    .join('\n')}\n</article>`
                : mode === 'to-markdown'
                  ? extractedText.replace(/--- Page (\d+) ---/g, '## Page $1')
                  : extractedText
            }
            filename={`${stripExt(pdfName)}.${mode === 'to-html' ? 'html' : mode === 'to-markdown' ? 'md' : 'txt'}`}
          />
        </div>
      )}

      {/* Group 4: Inspect / Compress / Compare / Presentation */}
      {group === 'inspect' && pdfBytes && (
        <div className="space-y-4">
          <div className="terminal-panel rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <select value={compressMode} onChange={(e) => setCompressMode(e.target.value as typeof compressMode)} className="terminal-input px-2.5 py-1.5 rounded">
                <option value="lossless">Lossless Re-save &amp; Strip Metadata</option>
                <option value="raster">Raster Recompress (Smaller Scan PDF)</option>
              </select>
              {compressMode === 'raster' && (
                <label>QUALITY {rasterDpiQuality}%: <input type="range" min={35} max={95} value={rasterDpiQuality} onChange={(e) => setRasterDpiQuality(Number(e.target.value))} className="accent-[var(--accent-emerald)]" /></label>
              )}
              <button type="button" disabled={busy} onClick={() => void runCompressOrScrub()} className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer">
                COMPRESS_&_DOWNLOAD
              </button>
            </div>
            <div className="flex items-center gap-2">
              <label className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer">
                <span>Compare 2nd PDF</span>
                <input
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) setSecondPdfBytes(new Uint8Array(await f.arrayBuffer()));
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => canvasRef.current?.requestFullscreen?.()}
                className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>PRESENT</span>
              </button>
            </div>
          </div>

          <div className={`grid gap-4 ${secondPdfBytes ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
            <div className="terminal-panel rounded-lg p-3">
              <div className="flex items-center justify-between font-mono text-xs mb-2">
                <span>VIEWER: {pdfName} (Page {currentPage}/{pageCount})</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} className="terminal-btn-secondary px-2 py-0.5 rounded">◀</button>
                  <button type="button" onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))} className="terminal-btn-secondary px-2 py-0.5 rounded">▶</button>
                </div>
              </div>
              <canvas ref={canvasRef} className="w-auto h-auto max-w-full max-h-[58vh] object-contain mx-auto rounded border border-[var(--border-subtle)]" />
            </div>
            {secondPdfBytes && (
              <div className="terminal-panel rounded-lg p-3">
                <div className="font-mono text-xs mb-2">COMPARE PDF #2 (Page {currentPage})</div>
                <canvas ref={compareCanvasRef} className="w-auto h-auto max-w-full max-h-[58vh] object-contain mx-auto rounded border border-[var(--border-subtle)]" />
              </div>
            )}
          </div>

          <CodeBlock title="PDF metadata & font report" value={inspectReport} filename={`${stripExt(pdfName)}-inspect.txt`} />
        </div>
      )}

      {/* Group 5: Create PDF */}
      {group === 'create' && (
        <div className="terminal-panel rounded-lg p-4 space-y-4 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <label className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer">
              <span>Select images</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  const list = Array.from(e.target.files ?? []);
                  if (list.length > 0) setSourceImages(list);
                }}
              />
            </label>
            {sourceImages.length > 0 && (
              <button type="button" onClick={() => void generatePdfFromImages()} className="terminal-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer">
                <Download className="w-3.5 h-3.5" />
                <span>Create PDF ({sourceImages.length})</span>
              </button>
            )}
          </div>
          <div>
            <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
              TEXT / MARKDOWN / HTML / EXTRACTED DOCX SOURCE → MULTI-PAGE PDF
            </label>
            <textarea
              rows={8}
              value={docSourceText}
              onChange={(e) => setDocSourceText(e.target.value)}
              className="terminal-input w-full p-3 rounded"
            />
          </div>
          <button type="button" onClick={() => void generatePdfFromText()} className="terminal-btn-primary px-4 py-2 rounded cursor-pointer">
            GENERATE_DOWNLOAD_PDF
          </button>
          <p className="text-[11px] text-[var(--text-muted)]">
            Note: Native DOCX/PPTX layout engines (pagination, embedded charts/animations) require LibreOffice or Word Print-to-PDF; dropping .docx/.pptx above extracts text locally via JSZip into clean PDF.
          </p>
        </div>
      )}

      {/* Group 6: Transparent Browser Security Notice + Local AES-256-GCM Container */}
      {group === 'security' && (
        <div className="terminal-panel rounded-lg p-4 space-y-3 font-mono text-xs">
          <div className="flex items-start gap-2.5 p-3 rounded border border-[var(--accent-amber)] bg-[var(--accent-amber-dim)] text-[var(--accent-amber)]">
            <Lock className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Transparent Client-Side PDF Encryption Notice:</strong> Pure-JS <code>pdf-lib</code> does not implement PDF standard AES/RC4 password stream encryption or decryption. Instead of faking PDF password protection, you can wrap any PDF inside a military-grade <strong>PBKDF2 + AES-256-GCM (.a2aenc)</strong> local encrypted container below — or use Raster Flatten above to disable text selection.
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="password"
              value={aesPassword}
              onChange={(e) => setAesPassword(e.target.value)}
              placeholder="Enter passphrase..."
              className="terminal-input flex-1 min-w-48 px-3 py-2 rounded"
            />
            <button
              type="button"
              disabled={!pdfBytes || !aesPassword}
              onClick={async () => {
                if (!pdfBytes) return;
                const enc = await encryptAesGcmBytes(pdfBytes, aesPassword);
                downloadBytes(enc, `${pdfName}.a2aenc`);
                setStatus(`Encrypted ${pdfName} → ${pdfName}.a2aenc (AES-256-GCM)`);
              }}
              className="terminal-btn-primary px-3 py-2 rounded cursor-pointer"
            >
              ENCRYPT_TO_.A2AENC
            </button>
            <button
              type="button"
              disabled={!pdfBytes || !aesPassword}
              onClick={async () => {
                if (!pdfBytes) return;
                try {
                  const plain = await decryptAesGcmBytes(pdfBytes, aesPassword);
                  downloadBytes(plain, pdfName.replace(/\.a2aenc$/, '') || 'decrypted.pdf', 'application/pdf');
                  setStatus('Decrypted .a2aenc container successfully.');
                } catch (err) {
                  setStatus(`ERROR: ${err instanceof Error ? err.message : 'Wrong password or invalid container'}`);
                }
              }}
              className="terminal-btn-secondary px-3 py-2 rounded cursor-pointer"
            >
              DECRYPT_.A2AENC
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
