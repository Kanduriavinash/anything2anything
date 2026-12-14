import { useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { RefreshCw } from 'lucide-react';
import { CodeBlock } from '../../components/common/CodeBlock';
import { copyToClipboard } from '../../utils/download';

type DesignTab = 'color' | 'css' | 'typo' | 'svg';

function resolveDesignTab(mode: string): DesignTab {
  if (['color', 'palette', 'contrast', 'blindness'].includes(mode)) return 'color';
  if (['type-scale', 'font-pair', 'font-inspect', 'clamp', 'responsive-font', 'spacing', 'px-rem', 'viewport', 'grid', 'golden-ratio'].includes(mode))
    return 'typo';
  if (mode.startsWith('svg-')) return 'svg';
  return 'css';
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sn = s / 100;
  const ln = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) => ln - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0,
  ];
}

function relLuminance([r, g, b]: [number, number, number]): number {
  const f = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrastRatio(hexA: string, hexB: string): number {
  const la = relLuminance(hexToRgb(hexA));
  const lb = relLuminance(hexToRgb(hexB));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function DesignStudioEngine({ mode }: { mode: string }) {
  const [tab, setTab] = useState<DesignTab>(() => resolveDesignTab(mode));

  // Color & Contrast
  const [hue, setHue] = useState(160);
  const [sat, setSat] = useState(84);
  const [light, setLight] = useState(39);
  const [bgContrastHex, setBgContrastHex] = useState('#06080c');

  // CSS Generators
  const [cssKind, setCssKind] = useState<'gradient' | 'shadow' | 'radius' | 'glass' | 'neumorphism' | 'brutalism' | 'blob'>(
    mode === 'shadow'
      ? 'shadow'
      : mode === 'radius'
        ? 'radius'
        : mode === 'glass'
          ? 'glass'
          : mode === 'neumorphism'
            ? 'neumorphism'
            : mode === 'brutalism'
              ? 'brutalism'
              : mode === 'blob'
                ? 'blob'
                : 'gradient'
  );
  const [gradAngle, setGradAngle] = useState(135);
  const [gradA, setGradA] = useState('#059669');
  const [gradB, setGradB] = useState('#f59e0b');
  const [shadowBlur, setShadowBlur] = useState(28);
  const [shadowY, setShadowY] = useState(12);
  const [radTL, setRadTL] = useState(28);
  const [radTR, setRadTR] = useState(64);
  const [radBR, setRadBR] = useState(36);
  const [radBL, setRadBL] = useState(72);

  // Typo / Layout
  const [basePx, setBasePx] = useState(16);
  const [scaleRatio, setScaleRatio] = useState(mode === 'golden-ratio' ? 1.618 : 1.25);
  const [minVw, setMinVw] = useState(375);
  const [maxVw, setMaxVw] = useState(1440);
  const [minFont, setMinFont] = useState(18);
  const [maxFont, setMaxFont] = useState(44);
  const [customFontName, setCustomFontName] = useState<string | null>(null);
  const [fontError, setFontError] = useState('');
  const loadedFaceRef = useRef<FontFace | null>(null);

  useEffect(() => {
    return () => {
      if (loadedFaceRef.current) {
        document.fonts.delete(loadedFaceRef.current);
        loadedFaceRef.current = null;
      }
    };
  }, []);

  // SVG
  const [svgCode, setSvgCode] = useState(
    '<!-- Created locally -->\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">\n  <rect x="8" y="8" width="104" height="104" rx="18" fill="#0b1017" stroke="#10b981" stroke-width="4" />\n  <circle cx="60" cy="60" r="26" fill="#f59e0b" />\n</svg>'
  );

  useEffect(() => {
    setTab(resolveDesignTab(mode));
  }, [mode]);

  const activeRgb = hslToRgb(hue, sat, light);
  const activeHex = rgbToHex(...activeRgb);
  const ratio = contrastRatio(activeHex, bgContrastHex);
  const harmonies = [
    rgbToHex(...hslToRgb((hue + 180) % 360, sat, light)),
    rgbToHex(...hslToRgb((hue + 30) % 360, sat, light)),
    rgbToHex(...hslToRgb((hue + 120) % 360, sat, light)),
    rgbToHex(...hslToRgb((hue + 240) % 360, sat, light)),
  ];

  const cssResult = useMemo(() => {
    if (cssKind === 'gradient') return `background: linear-gradient(${gradAngle}deg, ${gradA}, ${gradB});`;
    if (cssKind === 'shadow') return `box-shadow: 0px ${shadowY}px ${shadowBlur}px -4px rgba(16, 185, 129, 0.45);`;
    if (cssKind === 'radius') return `border-radius: ${radTL}% ${radTR}% ${radBR}% ${radBL}% / ${radBL}% ${radTL}% ${radTR}% ${radBR}%;`;
    if (cssKind === 'glass')
      return `background: rgba(16, 185, 129, 0.14);\nbackdrop-filter: blur(16px);\nborder: 1px solid rgba(52, 211, 153, 0.35);`;
    if (cssKind === 'neumorphism')
      return `background: #111823;\nbox-shadow: 8px 8px 18px #05070b, -8px -8px 18px #1b2638;`;
    if (cssKind === 'brutalism')
      return `background: #10b981;\ncolor: #06080c;\nborder: 3px solid #06080c;\nbox-shadow: 6px 6px 0px #f59e0b;`;
    return `border-radius: 58% 42% 65% 35% / 44% 62% 38% 56%;\nbackground: linear-gradient(135deg, ${gradA}, ${gradB});`;
  }, [cssKind, gradAngle, gradA, gradB, shadowBlur, shadowY, radTL, radTR, radBR, radBL]);

  const clampCss = useMemo(() => {
    const rootPx = Math.max(1, basePx);
    if (maxVw <= minVw) {
      return `/* Set Max viewport greater than Min viewport (${minVw}px) for fluid clamp() */`;
    }
    const lo = Math.min(minFont, maxFont);
    const hi = Math.max(minFont, maxFont);
    const slope = (maxFont - minFont) / (maxVw - minVw);
    const intercept = minFont - slope * minVw;
    return `font-size: clamp(${(lo / rootPx).toFixed(3)}rem, ${(intercept / rootPx).toFixed(3)}rem + ${(slope * 100).toFixed(3)}vw, ${(hi / rootPx).toFixed(3)}rem);`;
  }, [minFont, maxFont, minVw, maxVw, basePx]);

  const optimizedSvg = useMemo(() => {
    return svgCode
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
      .replace(/>\s+</g, '><')
      .trim();
  }, [svgCode]);

  const sanitizedSvgPreview = useMemo(() => {
    return DOMPurify.sanitize(optimizedSvg, {
      USE_PROFILES: { svg: true, svgFilters: true },
    });
  }, [optimizedSvg]);

  return (
    <div className="space-y-4 font-mono text-xs">
      <div className="flex flex-wrap gap-1.5 p-2 terminal-panel rounded-lg text-[11px]">
        {(
          [
            ['color', 'Color & WCAG Contrast'],
            ['css', 'CSS & Glass / Shadow / Blob'],
            ['typo', 'Clamp / Type Scale / PX↔REM / Fonts'],
            ['svg', 'SVG Optimizer & Inspector'],
          ] as Array<[DesignTab, string]>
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

      {tab === 'color' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded border border-white/20" style={{ backgroundColor: activeHex }} />
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">{activeHex}</div>
                  <div className="text-[var(--text-secondary)]">rgb({activeRgb.join(', ')}) · hsl({hue}, {sat}%, {light}%)</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setHue(Math.floor(Math.random() * 360));
                  setSat(55 + Math.floor(Math.random() * 40));
                  setLight(35 + Math.floor(Math.random() * 35));
                }}
                className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>RANDOM</span>
              </button>
            </div>

            <label className="block">HUE ({hue}°): <input type="range" min={0} max={360} value={hue} onChange={(e) => setHue(Number(e.target.value))} className="w-full accent-[var(--accent-emerald)]" /></label>
            <label className="block">SAT ({sat}%): <input type="range" min={0} max={100} value={sat} onChange={(e) => setSat(Number(e.target.value))} className="w-full accent-[var(--accent-emerald)]" /></label>
            <label className="block">LIGHT ({light}%): <input type="range" min={5} max={95} value={light} onChange={(e) => setLight(Number(e.target.value))} className="w-full accent-[var(--accent-emerald)]" /></label>

            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
              <div className="text-[var(--text-secondary)]">HARMONIES &amp; 8-STEP TINTS/SHADES (CLICK TO COPY):</div>
              <div className="grid grid-cols-4 gap-2">
                {harmonies.map((h, idx) => (
                  <button key={`${h}-${idx}`} type="button" onClick={() => void copyToClipboard(h)} className="terminal-elevated p-2 rounded cursor-pointer">
                    <div className="h-8 rounded mb-1" style={{ backgroundColor: h }} />
                    <div>{h}</div>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-8 gap-1">
                {[12, 22, 34, 46, 58, 70, 82, 92].map((lStep) => {
                  const hexStep = rgbToHex(...hslToRgb(hue, sat, lStep));
                  return (
                    <button key={lStep} type="button" onClick={() => void copyToClipboard(hexStep)} title={hexStep} className="h-7 rounded border border-white/10 cursor-pointer" style={{ backgroundColor: hexStep }} />
                  );
                })}
              </div>
            </div>
          </div>

          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span>WCAG contrast checker</span>
              <input type="color" value={bgContrastHex} onChange={(e) => setBgContrastHex(e.target.value)} className="w-9 h-7 cursor-pointer" />
            </div>
            <div className="p-6 rounded border border-[var(--border-subtle)] text-center" style={{ backgroundColor: bgContrastHex, color: activeHex }}>
              <div className="text-lg font-bold">Contrast Ratio: {ratio.toFixed(2)}:1</div>
              <div className="text-xs mt-1">
                AA Normal: {ratio >= 4.5 ? 'PASS' : 'FAIL'} · AAA Normal: {ratio >= 7 ? 'PASS' : 'FAIL'} · AA Large: {ratio >= 3 ? 'PASS' : 'FAIL'}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'css' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <select value={cssKind} onChange={(e) => setCssKind(e.target.value as typeof cssKind)} className="terminal-input w-full px-2.5 py-2 rounded">
              <option value="gradient">Linear Gradient</option>
              <option value="shadow">Box Shadow</option>
              <option value="radius">Organic Border Radius</option>
              <option value="glass">Glassmorphism</option>
              <option value="neumorphism">Neumorphism</option>
              <option value="brutalism">Neo-Brutalism</option>
              <option value="blob">CSS Blob</option>
            </select>
            {cssKind === 'gradient' && (
              <div className="space-y-2">
                <label className="block">ANGLE ({gradAngle}°): <input type="range" min={0} max={360} value={gradAngle} onChange={(e) => setGradAngle(Number(e.target.value))} className="w-full" /></label>
                <div className="flex gap-2">
                  <input type="color" value={gradA} onChange={(e) => setGradA(e.target.value)} className="flex-1 h-8" />
                  <input type="color" value={gradB} onChange={(e) => setGradB(e.target.value)} className="flex-1 h-8" />
                </div>
              </div>
            )}
            {cssKind === 'shadow' && (
              <div className="space-y-2">
                <label className="block">Y offset ({shadowY}px): <input type="range" min={-40} max={60} value={shadowY} onChange={(e) => setShadowY(Number(e.target.value))} className="w-full" /></label>
                <label className="block">BLUR ({shadowBlur}px): <input type="range" min={0} max={80} value={shadowBlur} onChange={(e) => setShadowBlur(Number(e.target.value))} className="w-full" /></label>
              </div>
            )}
            {cssKind === 'radius' && (
              <div className="grid grid-cols-2 gap-2">
                <label>TL ({radTL}%): <input type="range" min={0} max={100} value={radTL} onChange={(e) => setRadTL(Number(e.target.value))} className="w-full" /></label>
                <label>TR ({radTR}%): <input type="range" min={0} max={100} value={radTR} onChange={(e) => setRadTR(Number(e.target.value))} className="w-full" /></label>
                <label>BR ({radBR}%): <input type="range" min={0} max={100} value={radBR} onChange={(e) => setRadBR(Number(e.target.value))} className="w-full" /></label>
                <label>BL ({radBL}%): <input type="range" min={0} max={100} value={radBL} onChange={(e) => setRadBL(Number(e.target.value))} className="w-full" /></label>
              </div>
            )}
            <CodeBlock title="Generated CSS" value={cssResult} filename="style.css" />
          </div>

          <div className="terminal-panel rounded-lg p-6 flex items-center justify-center min-h-72 bg-[radial-gradient(circle_at_top,#10b98133,transparent_60%)]">
            <div
              className="w-52 h-52 flex items-center justify-center font-bold"
              style={
                cssKind === 'gradient'
                  ? { background: `linear-gradient(${gradAngle}deg, ${gradA}, ${gradB})`, borderRadius: 12 }
                  : cssKind === 'shadow'
                    ? { background: '#111823', borderRadius: 12, boxShadow: `0px ${shadowY}px ${shadowBlur}px -4px rgba(16, 185, 129, 0.45)` }
                    : cssKind === 'radius'
                      ? { background: gradA, borderRadius: `${radTL}% ${radTR}% ${radBR}% ${radBL}% / ${radBL}% ${radTL}% ${radTR}% ${radBR}%` }
                      : cssKind === 'glass'
                        ? { background: 'rgba(16,185,129,0.16)', backdropFilter: 'blur(16px)', border: '1px solid rgba(52,211,153,0.4)', borderRadius: 16 }
                        : cssKind === 'neumorphism'
                          ? { background: '#111823', borderRadius: 20, boxShadow: '8px 8px 18px #05070b, -8px -8px 18px #1b2638' }
                          : cssKind === 'brutalism'
                            ? { background: '#10b981', color: '#06080c', border: '3px solid #06080c', boxShadow: '6px 6px 0px #f59e0b' }
                            : { background: `linear-gradient(135deg, ${gradA}, ${gradB})`, borderRadius: '58% 42% 65% 35% / 44% 62% 38% 56%' }
              }
            >
              A2A PREVIEW
            </div>
          </div>
        </div>
      )}

      {tab === 'typo' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="text-[var(--accent-emerald)]">Fluid clamp() &amp; px ↔ rem</div>
            <div className="grid grid-cols-2 gap-2">
              <label>Min px: <input type="number" value={minFont} onChange={(e) => setMinFont(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>Max px: <input type="number" value={maxFont} onChange={(e) => setMaxFont(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>Min viewport: <input type="number" value={minVw} onChange={(e) => setMinVw(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>Max viewport: <input type="number" value={maxVw} onChange={(e) => setMaxVw(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
            </div>
            <CodeBlock title="Clamp CSS" value={clampCss} filename="clamp.css" />
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
              <div>Local font inspector (.ttf, .otf, .woff)</div>
              <input
                type="file"
                accept=".ttf,.otf,.woff,.woff2"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setFontError('');
                  try {
                    const face = new FontFace('A2ACustomPreview', await f.arrayBuffer());
                    await face.load();
                    if (loadedFaceRef.current) document.fonts.delete(loadedFaceRef.current);
                    loadedFaceRef.current = face;
                    document.fonts.add(face);
                    setCustomFontName(f.name);
                  } catch {
                    setFontError('Could not load that file as a valid font.');
                  }
                }}
              />
              {fontError && <div className="text-xs text-[var(--accent-danger)]">{fontError}</div>}
              {customFontName && (
                <div className="p-3 rounded bg-[var(--bg-input)] text-lg" style={{ fontFamily: 'A2ACustomPreview, sans-serif' }}>
                  {customFontName}: The quick brown fox jumps over 0123456789!
                </div>
              )}
            </div>
          </div>

          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-3">
              <label>Base px: <input type="number" value={basePx} onChange={(e) => setBasePx(Number(e.target.value))} className="terminal-input w-16 px-2 py-1 rounded" /></label>
              <select value={scaleRatio} onChange={(e) => setScaleRatio(Number(e.target.value))} className="terminal-input px-2 py-1 rounded">
                <option value={1.2}>Minor Third (1.2)</option>
                <option value={1.25}>Major Third (1.25)</option>
                <option value={1.333}>Perfect Fourth (1.333)</option>
                <option value={1.618}>Golden Ratio (1.618)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              {[0, 1, 2, 3, 4, 5].map((step) => {
                const px = basePx * Math.pow(scaleRatio, step);
                return (
                  <div key={step} className="flex items-baseline justify-between border-b border-[var(--border-subtle)] pb-1">
                    <span style={{ fontSize: Math.min(44, px) }}>Step {step}</span>
                    <span className="text-[var(--accent-emerald)]">{px.toFixed(1)}px / {(px / Math.max(1, basePx)).toFixed(2)}rem</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'svg' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <textarea rows={12} value={svgCode} onChange={(e) => setSvgCode(e.target.value)} className="terminal-input p-3 rounded" />
          <div className="space-y-3">
            <div className="terminal-panel rounded-lg p-4 flex items-center justify-center min-h-40" dangerouslySetInnerHTML={{ __html: sanitizedSvgPreview }} />
            <CodeBlock
              title={`Optimized SVG (${svgCode.length}B → ${optimizedSvg.length}B)`}
              value={optimizedSvg}
              filename="optimized.svg"
            />
          </div>
        </div>
      )}
    </div>
  );
}
