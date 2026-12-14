import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Mail, ShieldCheck } from 'lucide-react';
import { TOOL_BY_SLUG } from '../data/catalog';
import { INFO_DOCS } from '../data/guides';
import { getStoredTickets, saveStoredTicket } from '../utils/storage';

export function InfoPage({ pageKind }: { pageKind: 'privacy' | 'terms' | 'contact' | 'doc' }) {
  const { slug } = useParams<{ slug: string }>();

  const [topic, setTopic] = useState('Request a tool');
  const [subject, setSubject] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useState(() => getStoredTickets());

  if (pageKind === 'privacy') {
    return (
      <div className="max-w-4xl space-y-5">
        <div className="terminal-panel rounded-lg p-6 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--accent-emerald)]">
            <ShieldCheck className="w-4 h-4" />
            <span>Privacy</span>
          </div>
          <h1 className="text-2xl font-bold">How your files are handled</h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            anything2anything processes all files, PDFs, images, CAD drawings, audio waveforms, cryptographic keys, and datasets strictly inside your local browser memory.
          </p>
          <ul className="list-disc pl-5 text-xs text-[var(--text-secondary)] space-y-1.5">
            <li>Zero server file uploads: PDFs, images, and passwords never touch remote disks.</li>
            <li>localStorage stores only theme, density, Favorites, Recent tool history, Invoice drafts, and local support notes.</li>
            <li>IndexedDB temporarily stages dropped Universal Drop Zone files and wipes them once opened in a tool.</li>
            <li>Only the explicit HTTP Client tool performs network requests when you click Send Request.</li>
            <li>Anonymous page-view counts (no cookies, no file contents, no personal identity) are measured via Vercel Web Analytics so we can see which tools are used most.</li>
          </ul>
        </div>
      </div>
    );
  }

  if (pageKind === 'terms') {
    return (
      <div className="max-w-4xl terminal-panel rounded-lg p-6 space-y-3">
        <h1 className="text-2xl font-bold">Terms of Use</h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          anything2anything is free for both personal and commercial projects with zero output watermarks. You retain 100% ownership and intellectual property of every file, document, graphic, or key generated locally in your browser.
        </p>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          All tools run client-side on an &ldquo;as-is&rdquo; basis. Always keep backups of critical original files before performing destructive edits or irreversible redaction.
        </p>
      </div>
    );
  }

  if (pageKind === 'contact') {
    return (
      <div className="max-w-4xl space-y-5">
        <div className="terminal-panel rounded-lg p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-emerald)]">
            <Mail className="w-4 h-4" />
            <span>Saved locally on this device</span>
          </div>
          <h1 className="text-2xl font-bold">Contact &amp; tool requests</h1>
          <div className="flex flex-wrap gap-2 text-xs font-medium">
            {['Report a bug', 'Request a tool', 'Say hello'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTopic(t)}
                className={`px-3 py-1.5 rounded border cursor-pointer ${
                  topic === t
                    ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                    : 'terminal-btn-secondary'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <form
            className="space-y-3 text-xs"
            onSubmit={(e) => {
              e.preventDefault();
              if (!subject.trim() || !message.trim()) return;
              const next = saveStoredTicket({
                id: crypto.randomUUID().slice(0, 8).toUpperCase(),
                topic,
                subject: subject.trim(),
                email: email.trim(),
                message: message.trim(),
                createdAt: Date.now(),
                status: 'Saved locally',
              });
              setTickets(next);
              setSubject('');
              setMessage('');
            }}
          >
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="terminal-input w-full px-3 py-2 rounded" required />
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (optional)" className="terminal-input w-full px-3 py-2 rounded" />
            <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe the tool, bug, or feature..." className="terminal-input w-full p-3 rounded" required />
            <button type="submit" className="terminal-btn-primary px-4 py-2 rounded-md cursor-pointer">
              Save note
            </button>
          </form>
        </div>

        {tickets.length > 0 && (
          <div className="terminal-panel rounded-xl p-5 space-y-3 text-xs">
            <div className="font-semibold text-[var(--text-primary)]">Your saved notes ({tickets.length})</div>
            <div className="divide-y divide-[var(--border-subtle)]">
              {tickets.map((t) => (
                <div key={t.id} className="py-2.5 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-primary)] font-semibold">[{t.topic}] {t.subject}</span>
                    <span className="text-[var(--accent-emerald)]">{t.status}</span>
                  </div>
                  <p className="text-[var(--text-secondary)]">{t.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const doc = INFO_DOCS.find((d) => d.slug === slug) ?? INFO_DOCS[0];
  return (
    <div className="max-w-4xl space-y-5">
      <div className="terminal-panel rounded-lg p-6 space-y-4">
        <div className="text-xs font-medium text-[var(--accent-emerald)] capitalize">
          {doc.section} · {doc.readTime}
        </div>
        <h1 className="text-2xl font-bold">{doc.title}</h1>
        <p className="text-sm text-[var(--text-secondary)]">{doc.subtitle}</p>
        <div className="space-y-4 pt-2">
          {doc.blocks.map((b, i) => (
            <section key={i} className="space-y-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">{b.heading}</h2>
              {b.body.map((p, j) => (
                <p key={j} className="text-xs text-[var(--text-secondary)] leading-relaxed">{p}</p>
              ))}
              {b.bullets && (
                <ul className="list-disc pl-5 text-xs text-[var(--text-secondary)] space-y-1">
                  {b.bullets.map((li, k) => <li key={k}>{li}</li>)}
                </ul>
              )}
            </section>
          ))}
        </div>
        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap gap-2 text-xs font-medium">
          {doc.relatedSlugs.map((rs) => {
            const tool = TOOL_BY_SLUG[rs];
            return tool ? (
              <Link key={rs} to={`/tools/${rs}`} className="terminal-btn-secondary px-3 py-1.5 rounded-md">
                Open {tool.title} →
              </Link>
            ) : null;
          })}
        </div>
      </div>
    </div>
  );
}
