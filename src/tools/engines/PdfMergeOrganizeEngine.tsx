import { useCallback, useEffect, useState } from 'react';
import JSZip from 'jszip';
import { PDFDocument, degrees } from 'pdf-lib';
import { ArrowDown, ArrowUp, Copy, Download, RotateCw, Sparkles, Trash2 } from 'lucide-react';
import { DropFileArea } from '../../components/common/DropFileArea';
import { downloadBlob, downloadBytes, formatBytes, stripExt } from '../../utils/download';
import { createSamplePdfBytes, parsePageRangeExpression, withPdfJsDoc } from '../../utils/pdfUtils';

interface PdfDocEntry {
  id: string;
  name: string;
  bytes: Uint8Array;
  pageCount: number;
}

interface PageTile {
  id: string;
  docId: string;
  docName: string;
  pageIndex: number; // 0-based
  rotation: number;
  thumbUrl: string;
}

export function PdfMergeOrganizeEngine({ mode }: { mode: string }) {
  const [docs, setDocs] = useState<PdfDocEntry[]>([]);
  const [pages, setPages] = useState<PageTile[]>([]);
  const [outputName, setOutputName] = useState('merged-document.pdf');
  const [rangeExpr, setRangeExpr] = useState('1-2');
  const [reverseEven, setReverseEven] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  const addPdfBytesList = useCallback(async (items: Array<{ name: string; bytes: Uint8Array }>) => {
    setBusy(true);
    setStatus('Loading PDF pages locally...');
    try {
      const nextDocs: PdfDocEntry[] = [];
      const nextTiles: PageTile[] = [];

      for (const item of items) {
        const libDoc = await PDFDocument.load(item.bytes, { ignoreEncryption: false });
        const docId = crypto.randomUUID();
        const pageCount = libDoc.getPageCount();
        nextDocs.push({ id: docId, name: item.name, bytes: item.bytes, pageCount });

        // Render lightweight thumbnails via pdfjs-dist
        await withPdfJsDoc(item.bytes, async (pdfjsDoc) => {
          const canvas = document.createElement('canvas');
          for (let p = 1; p <= Math.min(pageCount, 40); p += 1) {
            const page = await pdfjsDoc.getPage(p);
            const vp = page.getViewport({ scale: 0.32 });
            canvas.width = Math.max(1, Math.floor(vp.width));
            canvas.height = Math.max(1, Math.floor(vp.height));
            await page.render({ canvas, viewport: vp }).promise;
            nextTiles.push({
              id: crypto.randomUUID(),
              docId,
              docName: item.name,
              pageIndex: p - 1,
              rotation: libDoc.getPage(p - 1).getRotation().angle,
              thumbUrl: canvas.toDataURL('image/jpeg', 0.72),
            });
          }
        });
        // For PDFs > 40 pages add remaining tiles without thumbnails to preserve speed
        for (let p = 41; p <= pageCount; p += 1) {
          nextTiles.push({
            id: crypto.randomUUID(),
            docId,
            docName: item.name,
            pageIndex: p - 1,
            rotation: libDoc.getPage(p - 1).getRotation().angle,
            thumbUrl: '',
          });
        }
      }

      setDocs((prev) => [...prev, ...nextDocs]);
      setPages((prev) => [...prev, ...nextTiles]);
      setStatus(`Loaded ${nextTiles.length} page(s).`);
    } catch (err) {
      setStatus(`ERROR: ${err instanceof Error ? err.message : 'Unable to parse PDF (encrypted PDFs are unsupported)'}`);
    } finally {
      setBusy(false);
    }
  }, []);

  const handleFiles = useCallback(
    async (files: File[]) => {
      const list: Array<{ name: string; bytes: Uint8Array }> = [];
      for (const f of files) {
        list.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
      }
      await addPdfBytesList(list);
    },
    [addPdfBytesList]
  );

  const loadSamplePdfs = async () => {
    const a = await createSamplePdfBytes('Contract Part A', 2);
    const b = await createSamplePdfBytes('Appendix Part B', 2);
    await addPdfBytesList([
      { name: 'sample-contract-a.pdf', bytes: a },
      { name: 'sample-appendix-b.pdf', bytes: b },
    ]);
  };

  useEffect(() => {
    if (mode === 'merge') setOutputName('merged-document.pdf');
    else setOutputName('organized-document.pdf');
  }, [mode]);

  const moveTile = (idx: number, dir: -1 | 1) => {
    setPages((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const buildAndDownloadCurrent = async (subset?: PageTile[], filename?: string) => {
    const activeTiles = subset ?? pages;
    if (activeTiles.length === 0) return;
    setBusy(true);
    try {
      const outDoc = await PDFDocument.create();
      const loadedCache = new Map<string, PDFDocument>();
      for (const d of docs) {
        loadedCache.set(d.id, await PDFDocument.load(d.bytes));
      }

      for (const tile of activeTiles) {
        const srcDoc = loadedCache.get(tile.docId);
        if (!srcDoc) continue;
        const [copied] = await outDoc.copyPages(srcDoc, [tile.pageIndex]);
        copied.setRotation(degrees(tile.rotation % 360));
        outDoc.addPage(copied);
      }

      const bytes = await outDoc.save();
      const outName = (filename ?? outputName).endsWith('.pdf')
        ? filename ?? outputName
        : `${filename ?? outputName}.pdf`;
      downloadBytes(bytes, outName, 'application/pdf');
      setStatus(`Exported ${activeTiles.length} page(s) → ${outName} (${formatBytes(bytes.byteLength)})`);
    } catch (err) {
      setStatus(`Error exporting PDF: ${err instanceof Error ? err.message : 'Unable to save PDF'}`);
    } finally {
      setBusy(false);
    }
  };

  const splitEveryPageZip = async () => {
    if (pages.length === 0) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      const loadedCache = new Map<string, PDFDocument>();
      for (const d of docs) {
        loadedCache.set(d.id, await PDFDocument.load(d.bytes));
      }
      for (let i = 0; i < pages.length; i += 1) {
        const tile = pages[i];
        const src = loadedCache.get(tile.docId);
        if (!src) continue;
        const single = await PDFDocument.create();
        const [p] = await single.copyPages(src, [tile.pageIndex]);
        p.setRotation(degrees(tile.rotation % 360));
        single.addPage(p);
        zip.file(`page-${String(i + 1).padStart(3, '0')}.pdf`, await single.save());
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(blob, `${stripExt(docs[0]?.name ?? 'document')}-split-pages.zip`);
      setStatus(`Split ${pages.length} single-page PDFs into ZIP.`);
    } catch (err) {
      setStatus(`Error splitting PDF: ${err instanceof Error ? err.message : 'Unable to split PDF'}`);
    } finally {
      setBusy(false);
    }
  };

  const applyInterleave = () => {
    const activeDocIds = Array.from(new Set(pages.map((p) => p.docId)));
    if (activeDocIds.length < 2) {
      setStatus('Load at least 2 PDFs with pages (front scans + back scans) to interleave.');
      return;
    }
    const first = pages.filter((p) => p.docId === activeDocIds[0]);
    const secondRaw = pages.filter((p) => p.docId === activeDocIds[1]);
    const second = reverseEven ? [...secondRaw].reverse() : secondRaw;
    const remainder = pages.filter((p) => p.docId !== activeDocIds[0] && p.docId !== activeDocIds[1]);
    const interleaved: PageTile[] = [];
    const maxLen = Math.max(first.length, second.length);
    for (let i = 0; i < maxLen; i += 1) {
      if (first[i]) interleaved.push(first[i]);
      if (second[i]) interleaved.push(second[i]);
    }
    setPages([...interleaved, ...remainder]);
    setStatus(
      remainder.length > 0
        ? `Interleaved PDF #1 and PDF #2 pages (kept ${remainder.length} page(s) from remaining PDFs).`
        : 'Interleaved PDF #1 and PDF #2 pages.'
    );
  };

  return (
    <div className="space-y-4">
      <DropFileArea
        accept=".pdf,application/pdf"
        multiple
        label="Drop one or more unencrypted PDFs here"
        sublabel="Lossless vector page copy via pdf-lib · Thumbnails via pdfjs-dist"
        onFiles={(f) => void handleFiles(f)}
      >
        <button
          type="button"
          onClick={() => void loadSamplePdfs()}
          className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
          <span>Load 2 sample PDFs</span>
        </button>
        {docs.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setDocs([]);
              setPages([]);
              setStatus('');
            }}
            className="terminal-btn-secondary px-3 py-1.5 rounded font-mono text-xs text-[var(--accent-danger)] cursor-pointer"
          >
            CLEAR
          </button>
        )}
      </DropFileArea>

      {status && (
        <div className="p-2.5 rounded border border-[var(--accent-emerald)] bg-[var(--accent-emerald-dim)] font-mono text-xs text-[var(--accent-emerald-bright)]">
          {status}
        </div>
      )}

      {pages.length > 0 && (
        <>
          {/* Quick Operations Bar */}
          <div className="terminal-panel rounded-lg p-4 space-y-3 font-mono text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPages((p) => p.map((t) => ({ ...t, rotation: (t.rotation + 90) % 360 })))}
                className="terminal-btn-secondary px-2.5 py-1.5 rounded cursor-pointer"
              >
                ROTATE_ALL_+90°
              </button>
              <button
                type="button"
                onClick={() => setPages((p) => [...p].reverse())}
                className="terminal-btn-secondary px-2.5 py-1.5 rounded cursor-pointer"
              >
                REVERSE_ORDER
              </button>
              <button
                type="button"
                onClick={() =>
                  void buildAndDownloadCurrent(
                    pages.filter((_, i) => i % 2 === 0),
                    'odd-pages.pdf'
                  )
                }
                className="terminal-btn-secondary px-2.5 py-1.5 rounded cursor-pointer"
              >
                EXPORT_ODD_PAGES
              </button>
              <button
                type="button"
                onClick={() =>
                  void buildAndDownloadCurrent(
                    pages.filter((_, i) => i % 2 === 1),
                    'even-pages.pdf'
                  )
                }
                className="terminal-btn-secondary px-2.5 py-1.5 rounded cursor-pointer"
              >
                EXPORT_EVEN_PAGES
              </button>
              <button
                type="button"
                onClick={() => void splitEveryPageZip()}
                className="terminal-btn-secondary px-2.5 py-1.5 rounded cursor-pointer"
              >
                SPLIT_ALL_TO_ZIP
              </button>
              {docs.length >= 2 && (
                <div className="flex items-center gap-2 border border-[var(--border-subtle)] px-2 py-1 rounded">
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reverseEven}
                      onChange={(e) => setReverseEven(e.target.checked)}
                    />
                    <span>Reverse 2nd</span>
                  </label>
                  <button
                    type="button"
                    onClick={applyInterleave}
                    className="text-[var(--accent-amber)] hover:underline cursor-pointer"
                  >
                    INTERLEAVE_2_PDFS
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
              <div className="flex flex-wrap items-center gap-2">
                <span>RANGE (e.g. 1-2,4):</span>
                <input
                  type="text"
                  value={rangeExpr}
                  onChange={(e) => setRangeExpr(e.target.value)}
                  className="terminal-input w-28 px-2 py-1 rounded"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nums = parsePageRangeExpression(rangeExpr, pages.length);
                    const sub = nums.map((n) => pages[n - 1]).filter(Boolean);
                    void buildAndDownloadCurrent(sub, 'extracted-pages.pdf');
                  }}
                  className="terminal-btn-secondary px-2.5 py-1 rounded cursor-pointer"
                >
                  EXTRACT_RANGE
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  className="terminal-input w-48 px-2.5 py-1.5 rounded"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void buildAndDownloadCurrent()}
                  className="terminal-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 rounded cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{mode === 'merge' ? 'MERGE_&_DOWNLOAD_PDF' : 'EXPORT_ORGANIZED_PDF'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Visual Page Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {pages.map((tile, idx) => (
              <div
                key={tile.id}
                className="terminal-panel rounded-md p-2 flex flex-col justify-between gap-2"
              >
                <div className="aspect-[3/4] bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded overflow-hidden flex items-center justify-center">
                  {tile.thumbUrl ? (
                    <img
                      src={tile.thumbUrl}
                      alt={`Page ${idx + 1}`}
                      style={{ transform: `rotate(${tile.rotation}deg)` }}
                      className="max-w-full max-h-full object-contain transition-transform"
                    />
                  ) : (
                    <span className="font-mono text-xs text-[var(--text-muted)]">P.{tile.pageIndex + 1}</span>
                  )}
                </div>
                <div className="font-mono text-[10px] text-[var(--text-secondary)] truncate">
                  #{idx + 1} · {tile.docName} (p.{tile.pageIndex + 1})
                </div>
                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    onClick={() => moveTile(idx, -1)}
                    className="terminal-btn-secondary p-1 rounded flex justify-center cursor-pointer"
                    title="Move Left"
                  >
                    <ArrowUp className="w-3 h-3 -rotate-90" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveTile(idx, 1)}
                    className="terminal-btn-secondary p-1 rounded flex justify-center cursor-pointer"
                    title="Move Right"
                  >
                    <ArrowDown className="w-3 h-3 -rotate-90" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPages((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, rotation: (p.rotation + 90) % 360 } : p))
                      )
                    }
                    className="terminal-btn-secondary p-1 rounded flex justify-center cursor-pointer"
                    title="Rotate +90°"
                  >
                    <RotateCw className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPages((prev) => {
                        const copy = [...prev];
                        copy.splice(idx + 1, 0, { ...tile, id: crypto.randomUUID() });
                        return copy;
                      })
                    }
                    className="terminal-btn-secondary p-1 rounded flex justify-center cursor-pointer"
                    title="Duplicate Page"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setPages((prev) => prev.filter((_, i) => i !== idx))}
                  className="terminal-btn-secondary w-full py-1 rounded font-mono text-[10px] text-[var(--accent-danger)] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>DELETE</span>
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
