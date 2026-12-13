import { useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { consumeHandoffFile, handoffRecordToFile } from '../../utils/fileHandoff';

interface DropFileAreaProps {
  accept?: string;
  multiple?: boolean;
  label?: string;
  sublabel?: string;
  onFiles: (files: File[]) => void;
  consumeHandoff?: boolean;
  children?: React.ReactNode;
}

export function DropFileArea({
  accept,
  multiple = false,
  label = 'Drop file(s) here or click to browse',
  sublabel = '100% browser-local execution · Zero uploads',
  onFiles,
  consumeHandoff = true,
  children,
}: DropFileAreaProps) {
  const { setActiveHandoffPreview } = useApp();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const onFilesRef = useRef(onFiles);

  useEffect(() => {
    onFilesRef.current = onFiles;
  }, [onFiles]);

  useEffect(() => {
    if (!consumeHandoff) return;
    let mounted = true;
    void (async () => {
      const record = await consumeHandoffFile();
      if (record && mounted) {
        setActiveHandoffPreview(null);
        onFilesRef.current([handoffRecordToFile(record)]);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [consumeHandoff, setActiveHandoffPreview]);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const list = Array.from(e.dataTransfer.files);
        if (list.length > 0) {
          onFiles(multiple ? list : [list[0]]);
        }
      }}
      className={`rounded-lg border border-dashed p-5 text-center transition ${
        dragging
          ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-dim)]'
          : 'border-[var(--border-strong)] bg-[var(--bg-input)] hover:border-[var(--accent-emerald)]'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          const list = Array.from(e.target.files ?? []);
          if (list.length > 0) {
            onFiles(multiple ? list : [list[0]]);
          }
          e.target.value = '';
        }}
      />
      <div className="flex flex-col items-center gap-2">
        <div className="w-10 h-10 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center">
          <Upload className="w-5 h-5 text-[var(--accent-emerald)]" />
        </div>
        <div className="text-sm font-medium text-[var(--text-primary)]">{label}</div>
        <div className="font-mono text-[11px] text-[var(--text-muted)]">{sublabel}</div>
        <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="terminal-btn-primary px-3 py-1.5 rounded font-mono text-xs cursor-pointer"
          >
            BROWSE_FILES
          </button>
          {children}
        </div>
      </div>
    </div>
  );
}
