import { useEffect, useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { CodeBlock } from '../../components/common/CodeBlock';
import {
  buildMarkdownToc,
  createSlugger,
  extractMarkdownHeadings,
} from '../../utils/markdownTools';
import { useTextHandoff } from '../../utils/useToolHandoff';

type TextTab = 'markdown' | 'transform' | 'extract' | 'fancy' | 'lorem';

function resolveTextTab(mode: string): TextTab {
  if (mode === 'html-to-md' || mode === 'md-links') return 'transform';
  if (mode.startsWith('md-')) return 'markdown';
  if (mode.startsWith('extract-') || mode === 'analyzer' || mode === 'dup-words' || mode === 'rep-phrases')
    return 'extract';
  if (['fancy', 'bold', 'italic', 'cursive', 'strike', 'upside', 'smallcaps', 'bubble', 'fancy-plain'].includes(mode))
    return 'fancy';
  if (mode === 'lorem') return 'lorem';
  return 'transform';
}

const SAMPLE_MD = `# Markdown Guide

Welcome to **anything2anything** — free tools that run right in your browser.

## Features
- Files stay in your browser tab
- Live preview sanitized with DOMPurify
- Example contact: \`hello@example.com\` · Example link: https://example.com

\`\`\`ts
# This comment inside a code block is ignored by the TOC
const localOnly = true;
console.log("Ready", localOnly);
\`\`\`
`;

function toWords(s: string): string[] {
  return s
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function mapUnicodeFont(text: string, kind: string): string {
  if (kind === 'strike') return Array.from(text).map((c) => (c === ' ' ? c : `${c}\u0336`)).join('');
  if (kind === 'upside') {
    const flip: Record<string, string> = {
      a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l',
      m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x',
      y: 'ʎ', z: 'z', '?': '¿', '!': '¡', '.': '˙',
    };
    return Array.from(text).reverse().map((c) => flip[c.toLowerCase()] ?? c).join('');
  }
  if (kind === 'smallcaps') {
    const sc: Record<string, string> = {
      a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ',
      m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
    };
    return Array.from(text).map((c) => sc[c.toLowerCase()] ?? c).join('');
  }
  if (kind === 'bubble') {
    return Array.from(text)
      .map((c) => {
        const code = c.charCodeAt(0);
        if (code >= 65 && code <= 90) return String.fromCodePoint(0x24b6 + (code - 65));
        if (code >= 97 && code <= 122) return String.fromCodePoint(0x24d0 + (code - 97));
        return c;
      })
      .join('');
  }
  const offset = kind === 'bold' ? 0x1d400 : kind === 'italic' ? 0x1d434 : 0x1d4d0;
  return Array.from(text)
    .map((c) => {
      if (kind === 'italic' && c === 'h') return '\u210e'; // Unicode Planck constant / italic h
      const code = c.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(offset + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(offset + 26 + (code - 97));
      return c;
    })
    .join('');
}

export function TextMarkdownEngine({ mode }: { mode: string }) {
  const [tab, setTab] = useState<TextTab>(() => resolveTextTab(mode));
  const [input, setInput] = useState(SAMPLE_MD);
  const [op, setOp] = useState(mode);
  const [findStr, setFindStr] = useState('A2A');
  const [replaceStr, setReplaceStr] = useState('LocalForge');
  const [fancyStyle, setFancyStyle] = useState(
    ['bold', 'italic', 'cursive', 'strike', 'upside', 'smallcaps', 'bubble'].includes(mode) ? mode : 'bold'
  );
  const [loremParas, setLoremParas] = useState(3);

  useTextHandoff((txt) => setInput(txt));

  useEffect(() => {
    setTab(resolveTextTab(mode));
    setOp(mode);
  }, [mode]);

  const metrics = useMemo(() => {
    const chars = input.length;
    const charsNoSpaces = input.replace(/\s/g, '').length;
    const words = input.trim() ? input.trim().split(/\s+/).length : 0;
    const lines = input ? input.split('\n').length : 0;
    const sentences = input.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
    const paragraphs = input.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length;
    const readMin = words === 0 ? 0 : Math.max(1, Math.ceil(words / 220));
    return { chars, charsNoSpaces, words, lines, sentences, paragraphs, readMin };
  }, [input]);

  const headings = useMemo(() => extractMarkdownHeadings(input), [input]);
  const tocMarkdown = useMemo(() => buildMarkdownToc(headings), [headings]);
  const minHeadingLevel = useMemo(
    () => (headings.length > 0 ? Math.min(...headings.map((h) => h.level)) : 1),
    [headings]
  );

  const markdownHtml = useMemo(() => {
    const nextSlug = createSlugger();
    const renderer = new marked.Renderer();
    renderer.heading = function ({ tokens, depth }) {
      const html = this.parser.parseInline(tokens);
      const rawPlain = html
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");
      const id = nextSlug(rawPlain);
      return `<h${depth} id="${id}">${html}</h${depth}>\n`;
    };
    const rawHtml = marked.parse(input, { async: false, renderer }) as string;
    return DOMPurify.sanitize(rawHtml, { ADD_ATTR: ['id'] });
  }, [input]);

  const transformedOutput = useMemo(() => {
    const w = toWords(input);
    switch (op) {
      case 'camel':
        return w.map((x, i) => (i === 0 ? x.toLowerCase() : x[0].toUpperCase() + x.slice(1).toLowerCase())).join('');
      case 'pascal':
        return w.map((x) => x[0].toUpperCase() + x.slice(1).toLowerCase()).join('');
      case 'snake':
        return w.map((x) => x.toLowerCase()).join('_');
      case 'kebab':
      case 'slug':
        return w.map((x) => x.toLowerCase()).join('-');
      case 'constant':
        return w.map((x) => x.toUpperCase()).join('_');
      case 'dot':
        return w.map((x) => x.toLowerCase()).join('.');
      case 'path':
        return w.map((x) => x.toLowerCase()).join('/');
      case 'lower':
        return input.toLowerCase();
      case 'upper':
        return input.toUpperCase();
      case 'title':
        return input.replace(/\w\S*/g, (t) => t[0].toUpperCase() + t.slice(1).toLowerCase());
      case 'sentence':
        return input.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, (c) => c.toUpperCase());
      case 'find-replace':
        return findStr ? input.split(findStr).join(replaceStr) : input;
      case 'dedupe-lines':
        return Array.from(new Set(input.split('\n'))).join('\n');
      case 'sort-lines':
        return input.split('\n').sort((a, b) => a.localeCompare(b)).join('\n');
      case 'reverse-lines':
        return input.split('\n').reverse().join('\n');
      case 'remove-empty':
        return input.split('\n').filter((l) => l.trim().length > 0).join('\n');
      case 'shuffle-lines': {
        const arr = input.split('\n');
        for (let i = arr.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr.join('\n');
      }
      case 'trim':
        return input.split('\n').map((l) => l.trim()).join('\n');
      case 'extra-spaces':
        return input.replace(/[ \t]{2,}/g, ' ');
      case 'strip-html':
        return input.replace(/<[^>]+>/g, '');
      case 'smart-quotes':
        return input
          .replace(/"([^"\n]*)"/g, '“$1”')
          .replace(/(^|[\s([—-])'([^'\n]*[a-zA-Z0-9.!?,])'(?=$|[\s.,!?;:)\]])/g, '$1‘$2’')
          .replace(/([a-zA-Z0-9])'([a-zA-Z0-9])/g, '$1’$2');
      case 'line-numbers':
        return input.split('\n').map((l, i) => `${String(i + 1).padStart(3, '0')} | ${l}`).join('\n');
      case 'whitespace':
        return input.replace(/ /g, '·').replace(/\t/g, '→   ').replace(/\n/g, '↵\n');
      case 'redact':
        return input
          .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL_REDACTED]')
          .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[IP_REDACTED]')
          .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN_REDACTED]')
          .replace(/(?<!\d)(?:\+\d{1,3}[ .-]?)?(?:\(\d{3}\)[ .-]?|\d{3}[ .-])\d{3}[ .-]\d{4}(?!\d)/g, '[PHONE_REDACTED]');
      case 'md-toc':
        return tocMarkdown || 'No headings found.';
      case 'md-links':
        return (input.match(/\[[^\]]+\]\([^)]+\)/g) ?? []).join('\n') || 'No Markdown links found.';
      case 'html-to-md':
        return input
          .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, lvl, body) => `${'#'.repeat(Number(lvl))} ${body.trim()}\n\n`)
          .replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, '**$1**')
          .replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, '*$1*')
          .replace(/<a[^>]*href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
          .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n')
          .replace(/<br\s*\/?>/gi, '\n')
          .replace(/<\/p>/gi, '\n\n')
          .replace(/<[^>]+>/g, '')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
      default:
        return input.split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
    }
  }, [input, op, findStr, replaceStr, tocMarkdown]);

  const extractedOutput = useMemo(() => {
    if (op === 'extract-urls') return (input.match(/https?:\/\/[^\s)]+/g) ?? []).join('\n');
    if (op === 'extract-emails') return (input.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? []).join('\n');
    if (op === 'extract-hashtags') return (input.match(/#[a-zA-Z0-9_]+/g) ?? []).join('\n');
    if (op === 'extract-mentions') return (input.match(/(?<![a-zA-Z0-9._%+-])@[a-zA-Z0-9_]+/g) ?? []).join('\n');
    if (op === 'extract-numbers') return (input.match(/(?<![0-9])-?\d+(?:\.\d+)?/g) ?? []).join('\n');
    if (op === 'extract-phones') {
      return (input.match(/(?<!\d)(?:\+\d{1,3}[ .-]?)?(?:\(\d{3}\)[ .-]?|\d{3}[ .-])\d{3}[ .-]\d{4}(?!\d)/g) ?? []).join('\n');
    }

    const words = input.toLowerCase().match(/\b[a-z0-9]+\b/g) ?? [];
    const freq = new Map<string, number>();
    words.forEach((w) => freq.set(w, (freq.get(w) ?? 0) + 1));
    return Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30)
      .map(([w, c]) => `${w}: ${c}`)
      .join('\n');
  }, [input, op]);

  const loremOutput = useMemo(() => {
    const bank =
      'Local browser execution protects sensitive documents without remote upload queues. Deterministic cryptography and canvas pipelines run inside isolated memory buffers for instant creative workflows.';
    return Array.from({ length: Math.min(20, Math.max(1, loremParas)) }, (_, i) => `Paragraph ${i + 1}: ${bank}`).join('\n\n');
  }, [loremParas]);

  return (
    <div className="space-y-4 font-mono text-xs">
      {/* Metrics Strip */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {[
          ['Chars', metrics.chars],
          ['Words', metrics.words],
          ['Lines', metrics.lines],
          ['Sentences', metrics.sentences],
          ['Paragraphs', metrics.paragraphs],
          ['Read time', `${metrics.readMin}m`],
        ].map(([k, v]) => (
          <div key={String(k)} className="terminal-panel rounded p-2.5">
            <div className="text-[11px] text-[var(--text-muted)]">{k}</div>
            <div className="text-sm font-bold text-[var(--accent-emerald)]">{v}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5 p-2 terminal-panel rounded-lg text-[11px]">
        {(
          [
            ['markdown', 'Markdown Studio'],
            ['transform', 'Case / Clean / Redact'],
            ['extract', 'Extract & Word Freq'],
            ['fancy', 'Fancy Unicode'],
            ['lorem', 'Lorem Ipsum'],
          ] as Array<[TextTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-2.5 py-1 rounded border cursor-pointer ${
              tab === id
                ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="terminal-panel rounded-lg overflow-hidden">
          <div className="px-3 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
            Input text
          </div>
          <textarea rows={16} value={input} onChange={(e) => setInput(e.target.value)} className="terminal-input w-full p-3 border-0" />
        </div>

        {tab === 'markdown' && (
          <div className="space-y-3">
            {(mode === 'md-toc' || headings.length > 0) && (
              <div className="space-y-3">
                <div className="terminal-panel rounded-lg overflow-hidden">
                  <div className="px-3 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[var(--text-primary)] font-semibold">
                    Table of contents ({headings.length})
                  </div>
                  {headings.length === 0 ? (
                    <div className="p-3 text-xs text-[var(--text-muted)]">
                      Add Markdown headings (for example, <code># Guide</code> or <code>## Setup</code>) to generate a table of contents.
                    </div>
                  ) : (
                    <nav className="p-3 space-y-1 font-sans text-xs">
                      {headings.map((h) => (
                        <div
                          key={h.id}
                          style={{ paddingLeft: `${Math.max(0, h.level - minHeadingLevel) * 16}px` }}
                        >
                          <a
                            href={`#${h.id}`}
                            onClick={(e) => {
                              e.preventDefault();
                              document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                            }}
                            className="text-[var(--accent-emerald)] hover:underline"
                          >
                            {h.text}
                          </a>
                        </div>
                      ))}
                    </nav>
                  )}
                </div>
                <CodeBlock
                  title="Markdown table of contents"
                  value={tocMarkdown || 'No headings found.'}
                  filename="toc.md"
                  maxHeightClass="max-h-48"
                />
              </div>
            )}

            <div className="terminal-panel rounded-lg overflow-hidden">
              <div className="px-3 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[var(--accent-emerald)] font-semibold">
                Preview
              </div>
              <div
                className="p-4 font-sans text-sm leading-relaxed space-y-3 max-h-[420px] overflow-auto terminal-scrollbar [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:text-base [&_h3]:font-semibold [&_code]:bg-[var(--bg-elevated)] [&_code]:px-1 [&_code]:rounded [&_pre]:bg-[var(--bg-input)] [&_pre]:p-3 [&_pre]:rounded [&_ul]:list-disc [&_ul]:pl-5"
                dangerouslySetInnerHTML={{ __html: markdownHtml }}
              />
            </div>
          </div>
        )}

        {tab === 'transform' && (
          <div className="space-y-3">
            <div className="terminal-panel rounded-lg p-3 flex flex-wrap gap-2">
              <select value={op} onChange={(e) => setOp(e.target.value)} className="terminal-input px-2.5 py-1.5 rounded flex-1">
                <option value="cleaner">Normalize Clean Text</option>
                <option value="redact">PII Text Redactor (Email/Phone/IP/SSN)</option>
                <option value="camel">camelCase</option>
                <option value="pascal">PascalCase</option>
                <option value="snake">snake_case</option>
                <option value="kebab">kebab-case</option>
                <option value="slug">URL slug</option>
                <option value="dot">dot.case</option>
                <option value="path">path/case</option>
                <option value="constant">CONSTANT_CASE</option>
                <option value="title">Title Case</option>
                <option value="sentence">Sentence case</option>
                <option value="upper">UPPERCASE</option>
                <option value="lower">lowercase</option>
                <option value="find-replace">Find &amp; Replace</option>
                <option value="dedupe-lines">Remove Duplicate Lines</option>
                <option value="sort-lines">Sort Lines A-Z</option>
                <option value="reverse-lines">Reverse Lines</option>
                <option value="remove-empty">Remove Empty Lines</option>
                <option value="shuffle-lines">Shuffle Lines</option>
                <option value="trim">Trim Line Whitespace</option>
                <option value="extra-spaces">Remove Extra Spaces</option>
                <option value="strip-html">Strip HTML Tags</option>
                <option value="smart-quotes">Smart Typographic Quotes</option>
                <option value="line-numbers">Add Line Numbers</option>
                <option value="whitespace">Whitespace Visualizer</option>
                <option value="md-toc">Markdown Table of Contents</option>
                <option value="md-links">Extract Markdown Links</option>
                <option value="html-to-md">HTML → Markdown</option>
              </select>
              {op === 'find-replace' && (
                <div className="flex gap-2 w-full">
                  <input value={findStr} onChange={(e) => setFindStr(e.target.value)} placeholder="Find..." className="terminal-input flex-1 px-2 py-1 rounded" />
                  <input value={replaceStr} onChange={(e) => setReplaceStr(e.target.value)} placeholder="Replace..." className="terminal-input flex-1 px-2 py-1 rounded" />
                </div>
              )}
            </div>
            <CodeBlock title="Transformed text" value={transformedOutput} filename="transformed.txt" maxHeightClass="max-h-[340px]" />
          </div>
        )}

        {tab === 'extract' && (
          <div className="space-y-3">
            <select value={op} onChange={(e) => setOp(e.target.value)} className="terminal-input w-full px-2.5 py-2 rounded">
              <option value="analyzer">Word Frequency Analyzer</option>
              <option value="extract-urls">Extract URLs</option>
              <option value="extract-emails">Extract Emails</option>
              <option value="extract-hashtags">Extract #Hashtags</option>
              <option value="extract-mentions">Extract @Mentions</option>
              <option value="extract-numbers">Extract Numbers</option>
              <option value="extract-phones">Extract Phone Numbers</option>
            </select>
            <CodeBlock title="Extracted items" value={extractedOutput} filename="extracted.txt" />
          </div>
        )}

        {tab === 'fancy' && (
          <div className="space-y-3">
            <select value={fancyStyle} onChange={(e) => setFancyStyle(e.target.value)} className="terminal-input w-full px-2.5 py-2 rounded">
              <option value="bold">Unicode Bold</option>
              <option value="italic">Unicode Italic</option>
              <option value="cursive">Unicode Cursive / Script</option>
              <option value="smallcaps">Unicode Small Caps</option>
              <option value="bubble">Unicode Bubble Circles</option>
              <option value="strike">Combining Strikethrough</option>
              <option value="upside">Upside Down Flip</option>
            </select>
            <CodeBlock title="Styled text" value={mapUnicodeFont(input, fancyStyle)} filename="unicode-text.txt" />
          </div>
        )}

        {tab === 'lorem' && (
          <div className="space-y-3">
            <div className="terminal-panel rounded-lg p-3 flex items-center gap-3">
              <span>PARAGRAPHS:</span>
              <input type="number" min={1} max={20} value={loremParas} onChange={(e) => setLoremParas(Number(e.target.value))} className="terminal-input w-20 px-2 py-1 rounded" />
            </div>
            <CodeBlock title="Placeholder text" value={loremOutput} filename="lorem.txt" />
          </div>
        )}
      </div>
    </div>
  );
}
