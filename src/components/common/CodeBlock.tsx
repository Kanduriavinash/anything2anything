import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { copyToClipboard, downloadText } from '../../utils/download';

interface CodeBlockProps {
  title?: string;
  value: string;
  filename?: string;
  mimeType?: string;
  maxHeightClass?: string;
}

export function CodeBlock({
  title = 'Output',
  value,
  filename = 'output.txt',
  mimeType = 'text/plain;charset=utf-8',
  maxHeightClass = 'max-h-96',
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="terminal-panel rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs">
        <span className="font-medium text-[var(--text-secondary)]">{title}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!value}
            onClick={async () => {
              const ok = await copyToClipboard(value);
              if (ok) {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }
            }}
            className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-[var(--accent-emerald)]" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            disabled={!value}
            onClick={() => downloadText(value, filename, mimeType)}
            className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>Download</span>
          </button>
        </div>
      </div>
      <pre
        className={`p-3 bg-[var(--bg-input)] font-mono text-xs text-[var(--text-primary)] overflow-auto terminal-scrollbar whitespace-pre-wrap break-words ${maxHeightClass}`}
      >
        {value || 'Waiting for input...'}
      </pre>
    </div>
  );
}
