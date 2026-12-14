import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FileUp, HardDrive, Sparkles, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TOOL_BY_SLUG } from '../../data/catalog';
import { formatBytes } from '../../utils/download';
import {
  clearHandoffStorage,
  getRecommendedSlugsForKind,
  inspectAndDetectFile,
  stageHandoffFile,
} from '../../utils/fileHandoff';

export function UniversalDropZone() {
  const { activeHandoffPreview, setActiveHandoffPreview } = useApp();
  const [dragging, setDragging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const processFile = async (file: File) => {
    setScanning(true);
    try {
      const record = await inspectAndDetectFile(file);
      await stageHandoffFile(record);
      setActiveHandoffPreview(record);
    } finally {
      setScanning(false);
    }
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.kind === 'file') {
          const f = item.getAsFile();
          if (f) {
            e.preventDefault();
            void processFile(f);
            return;
          }
        }
      }
      const text = e.clipboardData?.getData('text');
      if (text && text.trim().length > 0) {
        const ext = text.trim().startsWith('{') || text.trim().startsWith('[') ? 'json' : 'txt';
        const f = new File([text], `pasted-clipboard.${ext}`, { type: 'text/plain' });
        void processFile(f);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const recommendedTools = activeHandoffPreview
    ? getRecommendedSlugsForKind(activeHandoffPreview.detectedKind)
        .map((slug) => TOOL_BY_SLUG[slug])
        .filter(Boolean)
    : [];

  return (
    <div className="terminal-panel rounded-xl border border-[var(--border-subtle)] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs">
        <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
          <HardDrive className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
          <span>Quick file drop</span>
        </div>
        <span className="text-[var(--text-muted)]">Drop a file or press Ctrl+V</span>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void processFile(f);
        }}
        className={`p-5 transition ${
          dragging
            ? 'bg-[var(--accent-emerald-dim)] border-2 border-dashed border-[var(--accent-emerald)]'
            : 'bg-[var(--bg-surface)]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void processFile(f);
            e.target.value = '';
          }}
        />

        {!activeHandoffPreview ? (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-center sm:text-left">
              <div className="w-12 h-12 rounded-xl border border-[var(--accent-emerald)]/30 bg-[var(--accent-emerald-dim)] flex items-center justify-center shrink-0">
                <FileUp className="w-6 h-6 text-[var(--accent-emerald)]" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {scanning
                    ? 'Detecting file type...'
                    : 'Drop any image, PDF, DXF, CSV, JSON, ZIP, audio, video, or text file'}
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  We detect the format right in your browser and suggest matching tools. You can also press <kbd className="font-mono px-1 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px]">Ctrl+V</kbd>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="terminal-btn-primary px-4 py-2 rounded-lg text-xs shrink-0 cursor-pointer"
            >
              Choose file
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-[11px] px-2 py-1 rounded bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border border-[var(--accent-emerald)]">
                  {activeHandoffPreview.detectedLabel}
                </span>
                <div className="min-w-0">
                  <div className="font-mono text-xs text-[var(--text-primary)] truncate">
                    {activeHandoffPreview.name}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-muted)]">
                    {formatBytes(activeHandoffPreview.size)} · Staged locally in IndexedDB
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="terminal-btn-secondary px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer"
                >
                  Change file
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await clearHandoffStorage();
                    setActiveHandoffPreview(null);
                  }}
                  className="p-1.5 text-[var(--text-muted)] hover:text-[var(--accent-danger)]"
                  title="Clear staged file"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {activeHandoffPreview.textPreview && (
              <pre className="p-2.5 rounded bg-[var(--bg-input)] border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-secondary)] max-h-24 overflow-auto terminal-scrollbar">
                {activeHandoffPreview.textPreview}
              </pre>
            )}

            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] mb-2">
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
                <span>Open this file in:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {recommendedTools.map((tool) => (
                  <button
                    key={tool.slug}
                    type="button"
                    onClick={() => navigate(`/tools/${tool.slug}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium terminal-elevated hover:border-[var(--accent-emerald)] hover:text-[var(--accent-emerald)] transition cursor-pointer"
                  >
                    <span>{tool.title}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
