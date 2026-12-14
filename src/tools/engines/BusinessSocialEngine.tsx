import { useEffect, useMemo, useRef, useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Download, Plus, Printer, Trash2 } from 'lucide-react';
import { CodeBlock } from '../../components/common/CodeBlock';
import { downloadBlob, downloadBytes } from '../../utils/download';
import { STORAGE_KEYS } from '../../utils/storage';

type BizSocialTab = 'invoice' | 'biz-calc' | 'social-img' | 'social-copy';

interface LineItem {
  id: string;
  desc: string;
  qty: number;
  price: number;
}

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD', 'CHF', 'SGD', 'AED', 'NZD', 'SEK', 'NOK', 'PLN', 'BRL', 'MXN'];

const SOCIAL_PRESETS = [
  { id: 'og-image', label: 'Open Graph (1200×630)', w: 1200, h: 630 },
  { id: 'yt-thumb', label: 'YouTube Thumbnail (1280×720)', w: 1280, h: 720 },
  { id: 'ig-post', label: 'Instagram Post (1080×1080)', w: 1080, h: 1080 },
  { id: 'ig-story', label: 'Instagram Story (1080×1920)', w: 1080, h: 1920 },
  { id: 'x-post', label: 'X Post (1600×900)', w: 1600, h: 900 },
  { id: 'x-header', label: 'X Header (1500×500)', w: 1500, h: 500 },
  { id: 'li-post', label: 'LinkedIn Post (1200×627)', w: 1200, h: 627 },
  { id: 'li-banner', label: 'LinkedIn Banner (1584×396)', w: 1584, h: 396 },
  { id: 'yt-banner', label: 'YouTube Banner (2560×1440)', w: 2560, h: 1440 },
  { id: 'avatar', label: 'Profile Avatar (800×800)', w: 800, h: 800 },
];

function resolveBizTab(mode: string): BizSocialTab {
  if (['invoice', 'receipt', 'quote', 'po', 'proforma', 'bill', 'expense', 'packing-slip', 'credit-note'].includes(mode))
    return 'invoice';
  if (['margin', 'break-even', 'roas', 'markup', 'revenue', 'commission', 'inv-hours', 'conv-rate', 'ctr', 'cpm', 'cpc'].includes(mode))
    return 'biz-calc';
  if (['social-counter', 'thread-split', 'caption-fmt', 'line-break', 'hashtag-fmt'].includes(mode))
    return 'social-copy';
  return 'social-img';
}

export function BusinessSocialEngine({ mode }: { mode: string }) {
  const [tab, setTab] = useState<BizSocialTab>(() => resolveBizTab(mode));

  // Invoice / Doc Generator
  const [docType, setDocType] = useState(mode.toUpperCase());
  const [docNumber, setDocNumber] = useState('INV-2026-0042');
  const [fromOrg, setFromOrg] = useState('anything2anything Studio\n127.0.0.1 Localhost Ave');
  const [billTo, setBillTo] = useState('Acme Engineering LLC\nClient Ops Dept');
  const [currency, setCurrency] = useState('USD');
  const [qtyLabel, setQtyLabel] = useState('Qty');
  const [hidePrices, setHidePrices] = useState(mode === 'packing-slip');
  const [taxPct, setTaxPct] = useState(8);
  const [discountPct, setDiscountPct] = useState(0);
  const [shipping, setShipping] = useState(0);
  const [notes, setNotes] = useState('Thank you for your business. Generated 100% locally with zero watermarks.');
  const [items, setItems] = useState<LineItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.invoiceDraft);
      if (saved) return JSON.parse(saved) as LineItem[];
    } catch {
      // ignore
    }
    return [
      { id: '1', desc: 'Browser-Local Pipeline Architecture', qty: 10, price: 150 },
      { id: '2', desc: 'WebCrypto Security Audit', qty: 4, price: 180 },
    ];
  });

  // Biz Calc
  const [cost, setCost] = useState(40);
  const [sellPrice, setSellPrice] = useState(100);
  const [adSpend, setAdSpend] = useState(500);
  const [adRevenue, setAdRevenue] = useState(2400);
  const [clicks, setClicks] = useState(1200);
  const [impressions, setImpressions] = useState(45000);

  // Social Image Maker
  const [presetId, setPresetId] = useState(() =>
    SOCIAL_PRESETS.find((p) => p.id === mode)?.id ?? 'og-image'
  );
  const [headline, setHeadline] = useState('anything2anything — Private Local Tools');
  const [subtitle, setSubtitle] = useState('550+ free tools that run in your browser');
  const [bgTheme, setBgTheme] = useState<'cyber' | 'amber' | 'slate'>('cyber');
  const [textScale, setTextScale] = useState(1);
  const [roundAvatar, setRoundAvatar] = useState(mode === 'avatar');
  const [uploadedPhoto, setUploadedPhoto] = useState<HTMLImageElement | null>(null);
  const socialCanvasRef = useRef<HTMLCanvasElement>(null);

  // Social Copy
  const [socialText, setSocialText] = useState(
    'Ship faster with anything2anything: 550+ PDF, image, CAD, audio, and security utilities that run 100% locally inside your browser without uploading a single byte.\n\n#devtools #privacy #webassembly'
  );

  useEffect(() => {
    setTab(resolveBizTab(mode));
    if (mode === 'packing-slip') setHidePrices(true);
    const presetMatch = SOCIAL_PRESETS.find((p) => p.id === mode);
    if (presetMatch) setPresetId(presetMatch.id);
  }, [mode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.invoiceDraft, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const subtotal = items.reduce((s, it) => s + it.qty * it.price, 0);
  const discountAmt = subtotal * (discountPct / 100);
  const taxAmt = (subtotal - discountAmt) * (taxPct / 100);
  const grandTotal = subtotal - discountAmt + taxAmt + shipping;

  const downloadInvoicePdf = async () => {
    const doc = await PDFDocument.create();
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const regular = await doc.embedFont(StandardFonts.Helvetica);

    let page = doc.addPage([595.28, 841.89]);
    let y = 790;
    page.drawText(`${docType.toUpperCase()} #${docNumber}`, { x: 48, y, size: 18, font: bold, color: rgb(0.05, 0.25, 0.18) });
    y -= 28;
    page.drawText(`FROM: ${fromOrg.replace(/\n/g, ' | ')}`, { x: 48, y, size: 10, font: regular });
    y -= 16;
    page.drawText(`TO: ${billTo.replace(/\n/g, ' | ')}`, { x: 48, y, size: 10, font: regular });
    y -= 28;

    page.drawRectangle({ x: 48, y: y - 6, width: 500, height: 22, color: rgb(0.92, 0.96, 0.94) });
    page.drawText('Description', { x: 54, y, size: 10, font: bold });
    page.drawText(qtyLabel, { x: 340, y, size: 10, font: bold });
    if (!hidePrices) {
      page.drawText('Price', { x: 405, y, size: 10, font: bold });
      page.drawText('Amount', { x: 480, y, size: 10, font: bold });
    }
    y -= 24;

    for (const item of items) {
      if (y < 90) {
        page = doc.addPage([595.28, 841.89]);
        y = 790;
      }
      page.drawText(item.desc.slice(0, 48), { x: 54, y, size: 10, font: regular });
      page.drawText(String(item.qty), { x: 340, y, size: 10, font: regular });
      if (!hidePrices) {
        page.drawText(`${currency} ${item.price.toFixed(2)}`, { x: 405, y, size: 10, font: regular });
        page.drawText(`${currency} ${(item.qty * item.price).toFixed(2)}`, { x: 480, y, size: 10, font: regular });
      }
      y -= 20;
    }

    if (!hidePrices) {
      y -= 14;
      page.drawText(`Subtotal: ${currency} ${subtotal.toFixed(2)}`, { x: 390, y, size: 10, font: regular });
      y -= 16;
      page.drawText(`Tax (${taxPct}%): ${currency} ${taxAmt.toFixed(2)}`, { x: 390, y, size: 10, font: regular });
      y -= 18;
      page.drawText(`TOTAL: ${currency} ${grandTotal.toFixed(2)}`, { x: 390, y, size: 13, font: bold, color: rgb(0.05, 0.45, 0.3) });
    }

    y -= 32;
    page.drawText(notes.slice(0, 95), { x: 48, y, size: 9, font: regular, color: rgb(0.35, 0.4, 0.45) });

    downloadBytes(await doc.save(), `${docNumber.toLowerCase()}.pdf`, 'application/pdf');
  };

  // Render social canvas
  useEffect(() => {
    const c = socialCanvasRef.current;
    if (!c || tab !== 'social-img') return;
    const preset = SOCIAL_PRESETS.find((p) => p.id === presetId) ?? SOCIAL_PRESETS[0];
    c.width = preset.w;
    c.height = preset.h;
    const ctx = c.getContext('2d')!;

    if (roundAvatar) ctx.clearRect(0, 0, c.width, c.height);
    ctx.save();
    if (roundAvatar) {
      ctx.beginPath();
      ctx.arc(c.width / 2, c.height / 2, Math.min(c.width, c.height) / 2, 0, Math.PI * 2);
      ctx.clip();
    }

    const g = ctx.createLinearGradient(0, 0, c.width, c.height);
    if (bgTheme === 'cyber') {
      g.addColorStop(0, '#06080c');
      g.addColorStop(1, '#064e3b');
    } else if (bgTheme === 'amber') {
      g.addColorStop(0, '#140b03');
      g.addColorStop(1, '#b45309');
    } else {
      g.addColorStop(0, '#0f172a');
      g.addColorStop(1, '#1e293b');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.strokeStyle = 'rgba(16,185,129,0.14)';
    for (let x = 0; x < c.width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, c.height);
      ctx.stroke();
    }

    if (uploadedPhoto) {
      const s = Math.max(c.width / uploadedPhoto.naturalWidth, c.height / uploadedPhoto.naturalHeight);
      const dw = uploadedPhoto.naturalWidth * s;
      const dh = uploadedPhoto.naturalHeight * s;
      ctx.globalAlpha = 0.42;
      ctx.drawImage(uploadedPhoto, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
      ctx.globalAlpha = 1;
    }

    const baseSize = Math.round(Math.min(c.width, c.height) * 0.08 * textScale);
    ctx.fillStyle = '#e6edf3';
    ctx.font = `bold ${baseSize}px "Space Grotesk", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(headline, c.width / 2, c.height / 2 - baseSize * 0.25, c.width - 100);

    ctx.fillStyle = '#34d399';
    ctx.font = `${Math.max(16, Math.round(baseSize * 0.48))}px monospace`;
    ctx.fillText(subtitle, c.width / 2, c.height / 2 + baseSize * 0.65, c.width - 120);
    ctx.restore();
  }, [tab, presetId, headline, subtitle, bgTheme, textScale, roundAvatar, uploadedPhoto]);

  const threadChunks = useMemo(() => {
    const words = socialText.split(/\s+/);
    const posts: string[] = [];
    let cur = '';
    for (const w of words) {
      if (`${cur} ${w}`.trim().length > 265) {
        posts.push(cur.trim());
        cur = w;
      } else {
        cur = `${cur} ${w}`.trim();
      }
    }
    if (cur) posts.push(cur);
    return posts.map((p, i) => `${p}\n(${i + 1}/${posts.length})`).join('\n\n---\n\n');
  }, [socialText]);

  const isBizMode = tab === 'invoice' || tab === 'biz-calc';
  const visibleTabs: Array<[BizSocialTab, string]> = isBizMode
    ? [
        ['invoice', 'Invoice / Quote / PO PDF'],
        ['biz-calc', 'Margin / ROAS / Ad Metrics'],
      ]
    : [
        ['social-img', 'Social & OG Image Maker'],
        ['social-copy', 'Thread Split & Char Limits'],
      ];

  const profit = sellPrice - cost;
  const grossMarginText =
    sellPrice !== 0
      ? `${((profit / sellPrice) * 100).toFixed(2)}%`
      : 'N/A (selling price is $0 — cannot divide by zero)';
  const markupText =
    cost !== 0
      ? `${((profit / cost) * 100).toFixed(2)}%`
      : 'N/A (cost is $0 — cannot divide by zero)';
  const roasText =
    adSpend > 0
      ? `${(adRevenue / adSpend).toFixed(2)}× (${(((adRevenue - adSpend) / adSpend) * 100).toFixed(1)}% ROI)`
      : 'N/A (ad spend is $0)';
  const ctrText = impressions > 0 ? `${((clicks / impressions) * 100).toFixed(2)}%` : 'N/A';
  const cpcText = clicks > 0 ? `$${(adSpend / clicks).toFixed(2)}` : 'N/A';
  const cpmText = impressions > 0 ? `$${((adSpend / impressions) * 1000).toFixed(2)}` : 'N/A';

  return (
    <div className="space-y-4 font-mono text-xs">
      <div className="flex flex-wrap gap-1.5 p-2 terminal-panel rounded-lg text-[11px] no-print">
        {visibleTabs.map(([id, label]) => (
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

      {tab === 'invoice' && (
        <div className="space-y-4">
          <div className="terminal-panel rounded-lg p-4 space-y-4 no-print">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <select value={docType} onChange={(e) => setDocType(e.target.value)} className="terminal-input px-2.5 py-1.5 rounded">
                  {['INVOICE', 'RECEIPT', 'QUOTE', 'PURCHASE ORDER', 'PROFORMA', 'EXPENSE REPORT', 'PACKING SLIP', 'CREDIT NOTE'].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <input value={docNumber} onChange={(e) => setDocNumber(e.target.value)} className="terminal-input w-36 px-2.5 py-1.5 rounded" />
                <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="terminal-input px-2 py-1.5 rounded">
                  {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
                </select>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={hidePrices} onChange={(e) => setHidePrices(e.target.checked)} />
                  <span>Hide prices</span>
                </label>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => window.print()} className="terminal-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 rounded cursor-pointer"><Printer className="w-3.5 h-3.5" /><span>Print</span></button>
                <button type="button" onClick={() => void downloadInvoicePdf()} className="terminal-btn-primary inline-flex items-center gap-1 px-3 py-1.5 rounded cursor-pointer"><Download className="w-3.5 h-3.5" /><span>Download PDF</span></button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <textarea rows={2} value={fromOrg} onChange={(e) => setFromOrg(e.target.value)} className="terminal-input p-2.5 rounded" placeholder="From" />
              <textarea rows={2} value={billTo} onChange={(e) => setBillTo(e.target.value)} className="terminal-input p-2.5 rounded" placeholder="Bill To" />
            </div>

            <div className="space-y-2">
              {items.map((it) => (
                <div key={it.id} className="flex flex-wrap gap-2 items-center">
                  <input
                    value={it.desc}
                    onChange={(e) => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, desc: e.target.value } : x)))}
                    className="terminal-input flex-1 min-w-48 px-2.5 py-1.5 rounded"
                  />
                  <input
                    type="number"
                    value={it.qty}
                    onChange={(e) => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, qty: Number(e.target.value) } : x)))}
                    className="terminal-input w-20 px-2 py-1.5 rounded"
                  />
                  {!hidePrices && (
                    <input
                      type="number"
                      value={it.price}
                      onChange={(e) => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, price: Number(e.target.value) } : x)))}
                      className="terminal-input w-24 px-2 py-1.5 rounded"
                    />
                  )}
                  <button type="button" onClick={() => setItems((p) => p.filter((x) => x.id !== it.id))} className="p-1.5 text-[var(--accent-danger)] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setItems((p) => [...p, { id: crypto.randomUUID(), desc: 'New Line Item', qty: 1, price: 100 }])}
                className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add item</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <label>Quantity label: <input value={qtyLabel} onChange={(e) => setQtyLabel(e.target.value)} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>TAX (%): <input type="number" value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>DISCOUNT (%): <input type="number" value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>SHIPPING: <input type="number" value={shipping} onChange={(e) => setShipping(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
            </div>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} className="terminal-input w-full px-2.5 py-1.5 rounded" placeholder="Notes" />
          </div>

          {/* Printable A4 Preview */}
          <div className="bg-white text-slate-900 rounded-lg p-6 shadow-md font-sans space-y-4">
            <div className="flex justify-between border-b pb-3">
              <div>
                <h3 className="text-xl font-bold">{docType}</h3>
                <div className="text-xs text-slate-500">{docNumber}</div>
              </div>
              <div className="text-right text-xs whitespace-pre-line">{fromOrg}</div>
            </div>
            <div className="text-xs"><strong>To:</strong> {billTo}</div>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b bg-slate-100 text-left">
                  <th className="p-2">Description</th>
                  <th className="p-2">{qtyLabel}</th>
                  {!hidePrices && <th className="p-2">Price</th>}
                  {!hidePrices && <th className="p-2 text-right">Amount</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id} className="border-b">
                    <td className="p-2">{it.desc}</td>
                    <td className="p-2">{it.qty}</td>
                    {!hidePrices && <td className="p-2">{currency} {it.price.toFixed(2)}</td>}
                    {!hidePrices && <td className="p-2 text-right">{currency} {(it.qty * it.price).toFixed(2)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
            {!hidePrices && (
              <div className="text-right text-sm space-y-1">
                <div>Subtotal: {currency} {subtotal.toFixed(2)}</div>
                <div>Tax ({taxPct}%): {currency} {taxAmt.toFixed(2)}</div>
                <div className="text-lg font-bold">Total: {currency} {grandTotal.toFixed(2)}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'biz-calc' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="text-[var(--accent-emerald)]">Profit margin &amp; markup</div>
            <label className="block">COST ($): <input type="number" value={cost} onChange={(e) => setCost(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded mt-1" /></label>
            <label className="block">Selling price ($): <input type="number" value={sellPrice} onChange={(e) => setSellPrice(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded mt-1" /></label>
            <div className="terminal-elevated p-3 rounded space-y-1">
              <div>Profit: {profit < 0 ? `-$${Math.abs(profit).toFixed(2)}` : `$${profit.toFixed(2)}`}</div>
              <div>Gross Margin: <strong>{grossMarginText}</strong></div>
              <div>Markup: <strong>{markupText}</strong></div>
            </div>
          </div>

          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="text-[var(--accent-emerald)]">ROAS, CTR, CPM &amp; CPC</div>
            <div className="grid grid-cols-2 gap-2">
              <label>AD SPEND ($): <input type="number" value={adSpend} onChange={(e) => setAdSpend(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>REVENUE ($): <input type="number" value={adRevenue} onChange={(e) => setAdRevenue(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>CLICKS: <input type="number" value={clicks} onChange={(e) => setClicks(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>IMPRESSIONS: <input type="number" value={impressions} onChange={(e) => setImpressions(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
            </div>
            <div className="terminal-elevated p-3 rounded space-y-1">
              <div>ROAS: {roasText}</div>
              <div>CTR: {ctrText} | CPC: {cpcText} | CPM: {cpmText}</div>
            </div>
          </div>
        </div>
      )}

      {tab === 'social-img' && (
        <div className="space-y-4">
          <div className="terminal-panel rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select value={presetId} onChange={(e) => setPresetId(e.target.value)} className="terminal-input px-2 py-1.5 rounded">
              {SOCIAL_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Headline" className="terminal-input px-2.5 py-1.5 rounded" />
            <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Subtitle" className="terminal-input px-2.5 py-1.5 rounded" />
            <div className="flex gap-2 items-center">
              <select value={bgTheme} onChange={(e) => setBgTheme(e.target.value as typeof bgTheme)} className="terminal-input px-2 py-1.5 rounded">
                <option value="cyber">Emerald</option>
                <option value="amber">Amber Gold</option>
                <option value="slate">Slate Dark</option>
              </select>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={roundAvatar} onChange={(e) => setRoundAvatar(e.target.checked)} />
                <span>ROUND</span>
              </label>
            </div>
            <label className="terminal-btn-secondary px-3 py-1.5 rounded text-center cursor-pointer">
              <span>Add photo</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const img = new Image();
                  img.onload = () => setUploadedPhoto(img);
                  img.src = URL.createObjectURL(f);
                }}
              />
            </label>
            <label className="flex items-center gap-2">SCALE <input type="range" min={0.6} max={1.6} step={0.1} value={textScale} onChange={(e) => setTextScale(Number(e.target.value))} className="flex-1" /></label>
            <button
              type="button"
              onClick={() => socialCanvasRef.current?.toBlob((b) => b && downloadBlob(b, `${presetId}.png`), 'image/png')}
              className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer"
            >
              Export PNG
            </button>
          </div>
          <canvas ref={socialCanvasRef} className="max-w-full max-h-[54vh] mx-auto rounded border border-[var(--border-subtle)]" />
        </div>
      )}

      {tab === 'social-copy' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              ['X / Twitter', 280],
              ['Bluesky', 300],
              ['Threads', 500],
              ['Instagram', 2200],
              ['LinkedIn', 3000],
            ].map(([name, limit]) => {
              const over = socialText.length > Number(limit);
              return (
                <div key={String(name)} className="terminal-panel p-2.5 rounded">
                  <div className="text-[10px] text-[var(--text-muted)]">{name}</div>
                  <div className={`text-sm font-bold ${over ? 'text-[var(--accent-danger)]' : 'text-[var(--accent-emerald)]'}`}>
                    {socialText.length} / {limit}
                  </div>
                </div>
              );
            })}
          </div>
          <textarea rows={5} value={socialText} onChange={(e) => setSocialText(e.target.value)} className="terminal-input w-full p-3 rounded" />
          <CodeBlock title="Thread posts" value={threadChunks} filename="thread.txt" />
        </div>
      )}
    </div>
  );
}
