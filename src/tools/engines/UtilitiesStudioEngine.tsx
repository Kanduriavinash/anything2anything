import { useEffect, useMemo, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import { Dices, Download, Play, RotateCcw, Square } from 'lucide-react';
import { DropFileArea } from '../../components/common/DropFileArea';
import { computeAgeYears, computeDateDiff } from '../../utils/dateMath';
import { downloadBlob, downloadText, loadImageFromFile } from '../../utils/download';
import { safeEvalMath } from '../../utils/safeMath';

type UtilTab = 'qr' | 'barcode' | 'calc' | 'units' | 'finance' | 'time' | 'random';

function resolveUtilTab(mode: string): UtilTab {
  if (mode === 'qr' || mode === 'wifi-qr' || mode === 'vcard-qr' || mode === 'qr-scan') return 'qr';
  if (mode === 'barcode' || mode === 'ean' || mode === 'upc') return 'barcode';
  if (['unit', 'length', 'weight', 'temp', 'speed', 'area', 'volume', 'bytes', 'base', 'roman', 'words', 'amount-words', 'aspect-ratio', 'dpi', 'resolution'].includes(mode))
    return 'units';
  if (['loan', 'mortgage', 'compound', 'simple-int', 'emi', 'sip', 'cagr', 'inflation', 'savings', 'rule72', 'tip', 'discount', 'split-bill', 'unit-price', 'vat', 'salary', 'roi', 'freelance', 'fuel', 'electricity', 'bmi', 'calorie', 'pace'].includes(mode))
    return 'finance';
  if (['age', 'date-diff', 'time-calc', 'duration', 'workdays', 'add-days', 'week-num', 'iso-date', 'rel-time', 'timezone', 'world-clock', 'countdown', 'pomodoro', 'stopwatch', 'timer'].includes(mode))
    return 'time';
  if (['rand-num', 'rand-pick', 'rand-color', 'rand-name', 'dice'].includes(mode)) return 'random';
  return 'calc';
}

const UNIT_FACTORS: Record<string, Record<string, number>> = {
  length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
  weight: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.0283495, ton: 1000 },
  speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 0.514444 },
  area: { m2: 1, km2: 1e6, ft2: 0.092903, acre: 4046.856, hectare: 10000 },
  volume: { L: 1, mL: 0.001, m3: 1000, gal: 3.78541, cup: 0.236588 },
  bytes: { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 },
};

function toRoman(num: number): string {
  if (!Number.isFinite(num) || num < 1 || num > 3999) return 'Out of range (1–3999)';
  const pairs: Array<[number, string]> = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = Math.floor(num);
  let out = '';
  for (const [val, sym] of pairs) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

function numberToEnglishWords(n: number): string {
  if (!Number.isFinite(n)) return 'Out of range';
  if (Math.trunc(n) === 0) return n === 0 ? 'zero' : `${n < 0 ? 'negative ' : ''}zero (decimal part omitted)`;
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const below1000 = (num: number): string => {
    if (num < 20) return ones[num];
    if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 ? `-${ones[num % 10]}` : '');
    return `${ones[Math.floor(num / 100)]} hundred${num % 100 ? ` ${below1000(num % 100)}` : ''}`;
  };
  const scales = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion'];
  let num = Math.floor(Math.abs(n));
  if (num >= 1e18) return 'Out of range';
  const parts: string[] = [];
  let sIdx = 0;
  while (num > 0) {
    const chunk = num % 1000;
    if (chunk > 0) parts.unshift(`${below1000(chunk)}${scales[sIdx] ? ` ${scales[sIdx]}` : ''}`);
    num = Math.floor(num / 1000);
    sIdx += 1;
  }
  return (n < 0 ? 'negative ' : '') + parts.join(' ');
}

function escapeWifiField(val: string): string {
  return val.replace(/([\\;,:"])/g, '\\$1');
}

export function UtilitiesStudioEngine({ mode }: { mode: string }) {
  const [tab, setTab] = useState<UtilTab>(() => resolveUtilTab(mode));

  // QR
  const [qrType, setQrType] = useState<'link' | 'wifi' | 'vcard' | 'email'>(
    mode === 'wifi-qr' ? 'wifi' : mode === 'vcard-qr' ? 'vcard' : 'link'
  );
  const [qrLink, setQrLink] = useState('https://example.com');
  const [wifiSsid, setWifiSsid] = useState('MyNetwork');
  const [wifiPass, setWifiPass] = useState('SuperSecret123');
  const [vcardName, setVcardName] = useState('Alex Chen');
  const [vcardEmail, setVcardEmail] = useState('alex@example.org');
  const [qrEcc, setQrEcc] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [qrSize, setQrSize] = useState(320);
  const [qrSvg, setQrSvg] = useState('');
  const [qrPngUrl, setQrPngUrl] = useState('');
  const [qrError, setQrError] = useState('');
  const [qrScanResult, setQrScanResult] = useState('');

  // Barcode
  const [bcValue, setBcValue] = useState(mode === 'ean' ? '5901234123457' : mode === 'upc' ? '012345678905' : 'A2A-2026-LOCAL');
  const [bcFmt, setBcFmt] = useState(mode === 'ean' ? 'EAN13' : mode === 'upc' ? 'UPC' : 'CODE128');
  const [bcError, setBcError] = useState('');
  const bcSvgRef = useRef<SVGSVGElement>(null);

  // Sci Calc
  const [calcExpr, setCalcExpr] = useState('sqrt(144) + sin(pi / 2) * 25');
  const [calcHistory, setCalcHistory] = useState<string[]>([]);

  // Units & Base
  const [unitGroup, setUnitGroup] = useState<keyof typeof UNIT_FACTORS>('length');
  const [unitVal, setUnitVal] = useState(100);
  const [unitFrom, setUnitFrom] = useState('m');
  const [tempVal, setTempVal] = useState(25);
  const [tempUnit, setTempUnit] = useState<'C' | 'F' | 'K'>('C');
  const [baseDec, setBaseDec] = useState(255);
  const [aspectW, setAspectW] = useState(1920);
  const [aspectH, setAspectH] = useState(1080);

  // Finance + Math Extras
  const [principal, setPrincipal] = useState(250000);
  const [annualRate, setAnnualRate] = useState(6.5);
  const [years, setYears] = useState(15);
  const [weightKg, setWeightKg] = useState(72);
  const [heightCm, setHeightCm] = useState(176);
  const [pctX, setPctX] = useState(20);
  const [pctY, setPctY] = useState(250);
  const [primeTestNum, setPrimeTestNum] = useState(97);
  const [quadA, setQuadA] = useState(1);
  const [quadB, setQuadB] = useState(-5);
  const [quadC, setQuadC] = useState(6);

  // Time / Timers
  const [birthDate, setBirthDate] = useState('1996-05-14');
  const [dateA, setDateA] = useState('2026-01-01');
  const [dateB, setDateB] = useState('2026-12-31');
  const defaultTimerSec = mode === 'pomodoro' ? 25 * 60 : 180;
  const [timerSec, setTimerSec] = useState(defaultTimerSec);
  const [timerRunning, setTimerRunning] = useState(false);
  const [clockTick, setClockTick] = useState(() => Date.now());
  const timerDoneRef = useRef(false);
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<string[]>([]);

  // Random
  const [diceSides, setDiceSides] = useState(20);
  const [diceLog, setDiceLog] = useState<string[]>([]);
  const [pickerItems, setPickerItems] = useState('Alpha\nBeta\nGamma\nDelta');
  const [pickedWinner, setPickedWinner] = useState('');

  useEffect(() => {
    setTab(resolveUtilTab(mode));
  }, [mode]);

  const qrPayload = useMemo(() => {
    if (qrType === 'wifi') return `WIFI:T:WPA;S:${escapeWifiField(wifiSsid)};P:${escapeWifiField(wifiPass)};;`;
    if (qrType === 'vcard') return `BEGIN:VCARD\nVERSION:3.0\nFN:${vcardName}\nEMAIL:${vcardEmail}\nEND:VCARD`;
    if (qrType === 'email') return `mailto:${vcardEmail}`;
    return qrLink;
  }, [qrType, qrLink, wifiSsid, wifiPass, vcardName, vcardEmail]);

  useEffect(() => {
    if (tab !== 'qr') return;
    let active = true;
    void (async () => {
      try {
        const svg = await QRCode.toString(qrPayload || ' ', { type: 'svg', errorCorrectionLevel: qrEcc, margin: 2 });
        const dataUrl = await QRCode.toDataURL(qrPayload || ' ', { width: qrSize, errorCorrectionLevel: qrEcc, margin: 2 });
        if (!active) return;
        setQrError('');
        setQrSvg(svg);
        setQrPngUrl(dataUrl);
      } catch (err) {
        if (!active) return;
        setQrSvg('');
        setQrPngUrl('');
        setQrError(err instanceof Error ? err.message : 'Payload cannot be encoded in a QR code.');
      }
    })();
    return () => {
      active = false;
    };
  }, [tab, qrPayload, qrEcc, qrSize]);

  useEffect(() => {
    if (tab !== 'barcode' || !bcSvgRef.current) return;
    try {
      JsBarcode(bcSvgRef.current, bcValue || '0000', {
        format: bcFmt,
        lineColor: '#06080c',
        background: '#ffffff',
        displayValue: true,
      });
      setBcError('');
    } catch (err) {
      bcSvgRef.current.innerHTML = '';
      setBcError(err instanceof Error ? err.message : `Invalid value for ${bcFmt} barcode.`);
    }
  }, [tab, bcValue, bcFmt]);

  useEffect(() => {
    if (tab !== 'time') return;
    const id = setInterval(() => setClockTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [tab]);

  useEffect(() => {
    if (!timerRunning) return;
    timerDoneRef.current = false;
    const id = setInterval(() => {
      setTimerSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (timerRunning && timerSec === 0 && !timerDoneRef.current) {
      timerDoneRef.current = true;
      setTimerRunning(false);
      try {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        osc.frequency.value = 880;
        osc.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
        setTimeout(() => { void ctx.close().catch(() => {}); }, 500);
      } catch {
        // ignore audio unavailable
      }
    }
  }, [timerRunning, timerSec]);

  useEffect(() => {
    if (!swRunning) return;
    const start = performance.now() - swMs;
    const id = setInterval(() => setSwMs(performance.now() - start), 40);
    return () => clearInterval(id);
  }, [swRunning]);

  const calcResult = useMemo(() => safeEvalMath(calcExpr), [calcExpr]);

  const unitConversions = useMemo(() => {
    const factors = UNIT_FACTORS[unitGroup];
    const baseFactor = factors[unitFrom] ?? Object.values(factors)[0];
    const inBase = unitVal * baseFactor;
    return Object.entries(factors).map(([u, f]) => ({ unit: u, val: inBase / f }));
  }, [unitGroup, unitVal, unitFrom]);

  const gcdSafe = (a: number, b: number): number => {
    if (!Number.isFinite(a) || !Number.isFinite(b)) return 1;
    let x = Math.max(1, Math.round(Math.abs(a)));
    let y = Math.max(1, Math.round(Math.abs(b)));
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return Math.max(1, x);
  };
  const ratioValid = Number.isFinite(aspectW) && Number.isFinite(aspectH) && aspectW > 0 && aspectH > 0;
  const intW = ratioValid ? Math.max(1, Math.round(aspectW)) : 0;
  const intH = ratioValid ? Math.max(1, Math.round(aspectH)) : 0;
  const ratioGcd = ratioValid ? gcdSafe(intW, intH) : 1;

  const tempConversions = useMemo(() => {
    const c = tempUnit === 'C' ? tempVal : tempUnit === 'F' ? ((tempVal - 32) * 5) / 9 : tempVal - 273.15;
    return {
      C: c,
      F: (c * 9) / 5 + 32,
      K: c + 273.15,
    };
  }, [tempVal, tempUnit]);

  const financeStats = useMemo(() => {
    const r = annualRate / 100 / 12;
    const n = Math.max(1, years * 12);
    const pow = Math.pow(1 + r, n);
    const emi =
      !Number.isFinite(principal) || !Number.isFinite(r) || !Number.isFinite(n)
        ? NaN
        : r === 0
          ? principal / n
          : Number.isFinite(pow)
            ? (principal * r * pow) / (pow - 1)
            : principal * r;
    const totalPaid = emi * n;
    const compoundTotal = principal * Math.pow(1 + annualRate / 100, years);
    const bmi = heightCm > 0 ? weightKg / Math.pow(heightCm / 100, 2) : NaN;
    return { emi, totalPaid, totalInterest: totalPaid - principal, compoundTotal, bmi };
  }, [principal, annualRate, years, weightKg, heightCm]);

  const dateDiff = useMemo(() => computeDateDiff(dateA, dateB), [dateA, dateB]);
  const ageYears = useMemo(() => computeAgeYears(birthDate), [birthDate]);

  return (
    <div className="space-y-4 font-mono text-xs">
      <div className="flex flex-wrap gap-1.5 p-2 terminal-panel rounded-lg text-[11px]">
        {(
          [
            ['qr', 'QR Studio & Scanner'],
            ['barcode', 'Barcodes'],
            ['calc', 'Scientific Calc'],
            ['units', 'Units / Base / Words'],
            ['finance', 'Loans / Interest / BMI'],
            ['time', 'Dates / World Clock / Timers'],
            ['random', 'Dice & Randomizer'],
          ] as Array<[UtilTab, string]>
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

      {tab === 'qr' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <select value={qrType} onChange={(e) => setQrType(e.target.value as typeof qrType)} className="terminal-input w-full px-2.5 py-2 rounded">
              <option value="link">URL / Text</option>
              <option value="wifi">Wi-Fi Login</option>
              <option value="vcard">vCard Contact</option>
              <option value="email">Email Link</option>
            </select>
            {qrType === 'link' && <textarea rows={3} value={qrLink} onChange={(e) => setQrLink(e.target.value)} className="terminal-input w-full p-2.5 rounded" />}
            {qrType === 'wifi' && (
              <div className="grid grid-cols-2 gap-2">
                <input value={wifiSsid} onChange={(e) => setWifiSsid(e.target.value)} placeholder="SSID" className="terminal-input px-2.5 py-1.5 rounded" />
                <input value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} placeholder="Password" className="terminal-input px-2.5 py-1.5 rounded" />
              </div>
            )}
            {(qrType === 'vcard' || qrType === 'email') && (
              <div className="grid grid-cols-2 gap-2">
                {qrType === 'vcard' && (
                  <input value={vcardName} onChange={(e) => setVcardName(e.target.value)} placeholder="Full Name" className="terminal-input px-2.5 py-1.5 rounded" />
                )}
                <input value={vcardEmail} onChange={(e) => setVcardEmail(e.target.value)} placeholder="Email" className="terminal-input px-2.5 py-1.5 rounded" />
              </div>
            )}
            <div className="flex flex-wrap gap-3 items-center">
              <select value={qrEcc} onChange={(e) => setQrEcc(e.target.value as typeof qrEcc)} className="terminal-input px-2 py-1 rounded">
                <option value="L">ECC L (7%)</option>
                <option value="M">ECC M (15%)</option>
                <option value="Q">ECC Q (25%)</option>
                <option value="H">ECC H (30%)</option>
              </select>
              <label>SIZE: <input type="number" min={128} max={1024} value={qrSize} onChange={(e) => setQrSize(Number(e.target.value))} className="terminal-input w-20 px-2 py-1 rounded" /></label>
            </div>
            <DropFileArea
              accept="image/*"
              label="Drop an image containing a QR code to scan"
              onFiles={async (fs) => {
                try {
                  const img = await loadImageFromFile(fs[0]);
                  const c = document.createElement('canvas');
                  c.width = img.naturalWidth;
                  c.height = img.naturalHeight;
                  const ctx = c.getContext('2d')!;
                  ctx.drawImage(img, 0, 0);
                  const id = ctx.getImageData(0, 0, c.width, c.height);
                  const code = jsQR(id.data, c.width, c.height);
                  setQrScanResult(code ? `Decoded: ${code.data}` : 'No QR code detected in image.');
                } catch {
                  setQrScanResult('Could not read that image file.');
                }
              }}
            />
            {qrScanResult && <div className="p-2 rounded bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)]">{qrScanResult}</div>}
          </div>

          <div className="terminal-panel rounded-lg p-4 flex flex-col items-center justify-center gap-4">
            {qrError && (
              <div className="w-full p-2.5 rounded border border-[var(--accent-danger)] bg-rose-500/10 text-[var(--accent-danger)]">
                {qrError}
              </div>
            )}
            {qrPngUrl && <img src={qrPngUrl} alt="QR Code" className="w-56 h-56 rounded border border-[var(--border-subtle)] bg-white p-2" />}
            {qrPngUrl && (
              <div className="flex gap-2">
                <button type="button" onClick={() => downloadText(qrSvg, 'qr-code.svg', 'image/svg+xml')} className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer">Export SVG</button>
                <a href={qrPngUrl} download="qr-code.png" className="terminal-btn-primary inline-flex items-center gap-1 px-3 py-1.5 rounded">
                  <Download className="w-3.5 h-3.5" />
                  <span>Export PNG</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'barcode' && (
        <div className="terminal-panel rounded-lg p-4 space-y-4">
          <div className="flex flex-wrap gap-3">
            <select value={bcFmt} onChange={(e) => setBcFmt(e.target.value)} className="terminal-input px-2.5 py-1.5 rounded">
              <option value="CODE128">Code 128</option>
              <option value="EAN13">EAN-13</option>
              <option value="EAN8">EAN-8</option>
              <option value="UPC">UPC-A</option>
              <option value="CODE39">Code 39</option>
            </select>
            <input value={bcValue} onChange={(e) => setBcValue(e.target.value)} className="terminal-input flex-1 px-3 py-1.5 rounded" />
            <button
              type="button"
              disabled={Boolean(bcError)}
              onClick={() => {
                if (!bcSvgRef.current || bcError) return;
                downloadBlob(new Blob([new XMLSerializer().serializeToString(bcSvgRef.current)], { type: 'image/svg+xml' }), 'barcode.svg');
              }}
              className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer"
            >
              Download SVG
            </button>
          </div>
          {bcError && (
            <div className="p-2.5 rounded border border-[var(--accent-danger)] bg-rose-500/10 text-[var(--accent-danger)]">
              {bcError}
            </div>
          )}
          <div className="bg-white p-4 rounded flex justify-center">
            <svg ref={bcSvgRef} />
          </div>
        </div>
      )}

      {tab === 'calc' && (
        <div className="terminal-panel rounded-lg p-4 space-y-3">
          <input value={calcExpr} onChange={(e) => setCalcExpr(e.target.value)} className="terminal-input w-full px-3 py-2.5 rounded text-sm" />
          <div className="flex items-center justify-between p-3 rounded bg-[var(--bg-input)] border border-[var(--border-subtle)]">
            <span className="text-[var(--text-muted)]">Result:</span>
            <span className="text-xl font-bold text-[var(--accent-emerald-bright)]">{calcResult}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {['sin(', 'cos(', 'tan(', 'sqrt(', 'log(', 'pi', 'e', '**2', '(', ')'].map((tok) => (
              <button key={tok} type="button" onClick={() => setCalcExpr((p) => p + tok)} className="terminal-btn-secondary px-2.5 py-1 rounded cursor-pointer">{tok}</button>
            ))}
            <button type="button" onClick={() => setCalcHistory((h) => [`${calcExpr} = ${calcResult}`, ...h.slice(0, 9)])} className="terminal-btn-primary px-3 py-1 rounded ml-auto cursor-pointer">Save to history</button>
          </div>
          {calcHistory.length > 0 && <div className="text-[11px] text-[var(--text-secondary)] space-y-1">{calcHistory.map((h, i) => <div key={i}>{h}</div>)}</div>}
        </div>
      )}

      {tab === 'units' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="flex gap-2">
              <select value={unitGroup} onChange={(e) => { const g = e.target.value as keyof typeof UNIT_FACTORS; setUnitGroup(g); setUnitFrom(Object.keys(UNIT_FACTORS[g])[0]); }} className="terminal-input px-2 py-1 rounded">
                {Object.keys(UNIT_FACTORS).map((k) => <option key={k} value={k}>{k.toUpperCase()}</option>)}
              </select>
              <input type="number" value={unitVal} onChange={(e) => setUnitVal(Number(e.target.value))} className="terminal-input flex-1 px-2 py-1 rounded" />
              <select value={unitFrom} onChange={(e) => setUnitFrom(e.target.value)} className="terminal-input px-2 py-1 rounded">
                {Object.keys(UNIT_FACTORS[unitGroup]).map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {unitConversions.map((c) => (
                <div key={c.unit} className="terminal-elevated p-2 rounded flex justify-between">
                  <span className="text-[var(--text-muted)]">{c.unit}</span>
                  <span className="text-[var(--accent-emerald)]">{c.val.toPrecision(6)}</span>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
              <div className="text-[var(--text-secondary)]">Temperature (°C / °F / K)</div>
              <div className="flex gap-2">
                <input type="number" value={tempVal} onChange={(e) => setTempVal(Number(e.target.value))} className="terminal-input flex-1 px-2 py-1 rounded" />
                <select value={tempUnit} onChange={(e) => setTempUnit(e.target.value as 'C' | 'F' | 'K')} className="terminal-input px-2 py-1 rounded">
                  <option value="C">°C</option>
                  <option value="F">°F</option>
                  <option value="K">K</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="terminal-elevated p-2 rounded text-center">{tempConversions.C.toFixed(2)} °C</div>
                <div className="terminal-elevated p-2 rounded text-center">{tempConversions.F.toFixed(2)} °F</div>
                <div className="terminal-elevated p-2 rounded text-center">{tempConversions.K.toFixed(2)} K</div>
              </div>
            </div>
          </div>

          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <label className="block">Number to bases, Roman numerals &amp; words: <input type="number" value={baseDec} onChange={(e) => setBaseDec(Number(e.target.value))} className="terminal-input w-full px-2.5 py-1.5 rounded mt-1" /></label>
            <div className="space-y-1 text-[11px]">
              <div>BIN: {baseDec.toString(2)}</div>
              <div>OCT: {baseDec.toString(8)}</div>
              <div>HEX: 0x{baseDec.toString(16).toUpperCase()}</div>
              <div>ROMAN: {toRoman(baseDec)}</div>
              <div>WORDS: {numberToEnglishWords(baseDec)}</div>
            </div>
            <div className="pt-2 border-t border-[var(--border-subtle)] flex gap-2 items-center">
              <span>ASPECT:</span>
              <input type="number" value={aspectW} onChange={(e) => setAspectW(Number(e.target.value))} className="terminal-input w-20 px-2 py-1 rounded" />
              <span>×</span>
              <input type="number" value={aspectH} onChange={(e) => setAspectH(Number(e.target.value))} className="terminal-input w-20 px-2 py-1 rounded" />
              <span className="text-[var(--accent-amber)]">
                {ratioValid
                  ? `${Math.round(intW / ratioGcd)}:${Math.round(intH / ratioGcd)} (${((aspectW * aspectH) / 1e6).toFixed(2)} MP)`
                  : 'Enter positive dimensions'}
              </span>
            </div>
          </div>
        </div>
      )}

      {tab === 'finance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="text-[var(--accent-emerald)]">LOAN / EMI / MORTGAGE / COMPOUND</div>
            <label className="block">PRINCIPAL: <input type="number" value={principal} onChange={(e) => setPrincipal(Number(e.target.value))} className="terminal-input w-full px-2.5 py-1.5 rounded mt-1" /></label>
            <label className="block">ANNUAL RATE (%): <input type="number" step="0.1" value={annualRate} onChange={(e) => setAnnualRate(Number(e.target.value))} className="terminal-input w-full px-2.5 py-1.5 rounded mt-1" /></label>
            <label className="block">YEARS: <input type="number" value={years} onChange={(e) => setYears(Number(e.target.value))} className="terminal-input w-full px-2.5 py-1.5 rounded mt-1" /></label>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <div className="terminal-elevated p-2.5 rounded"><div className="text-[10px] text-[var(--text-muted)]">MONTHLY EMI</div><div className="text-sm font-bold text-[var(--accent-emerald-bright)]">{Number.isFinite(financeStats.emi) ? financeStats.emi.toFixed(2) : 'N/A'}</div></div>
              <div className="terminal-elevated p-2.5 rounded"><div className="text-[10px] text-[var(--text-muted)]">TOTAL INTEREST</div><div className="text-sm font-bold text-[var(--accent-amber)]">{Number.isFinite(financeStats.totalInterest) ? financeStats.totalInterest.toFixed(2) : 'N/A'}</div></div>
              <div className="terminal-elevated p-2.5 rounded"><div className="text-[10px] text-[var(--text-muted)]">COMPOUND FUTURE</div><div className="text-sm font-bold">{Number.isFinite(financeStats.compoundTotal) ? financeStats.compoundTotal.toFixed(2) : 'Overflow'}</div></div>
              <div className="terminal-elevated p-2.5 rounded"><div className="text-[10px] text-[var(--text-muted)]">RULE OF 72 DOUBLING</div><div className="text-sm font-bold">{annualRate > 0 ? `${(72 / annualRate).toFixed(1)} yrs` : 'N/A'}</div></div>
            </div>
          </div>

          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="text-[var(--accent-emerald)]">BMI, percentages, quadratic &amp; primes</div>
            <div className="grid grid-cols-2 gap-2">
              <label>WEIGHT (KG): <input type="number" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>HEIGHT (CM): <input type="number" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>PCT X (%): <input type="number" value={pctX} onChange={(e) => setPctX(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>OF BASE Y: <input type="number" value={pctY} onChange={(e) => setPctY(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
            </div>
            <div className="terminal-elevated p-2.5 rounded space-y-1 text-[11px]">
              <div>BMI: <strong className="text-[var(--accent-emerald-bright)]">{Number.isFinite(financeStats.bmi) ? financeStats.bmi.toFixed(1) : 'N/A'}</strong> ({!Number.isFinite(financeStats.bmi) ? 'Enter valid height & weight' : financeStats.bmi < 18.5 ? 'Underweight' : financeStats.bmi < 25 ? 'Normal' : financeStats.bmi < 30 ? 'Overweight' : 'Obese'})</div>
              <div>{pctX}% of {pctY} = <strong>{((pctX / 100) * pctY).toFixed(2)}</strong> | Discounted: <strong>{(pctY * (1 - pctX / 100)).toFixed(2)}</strong> | +Tax: <strong>{(pctY * (1 + pctX / 100)).toFixed(2)}</strong></div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <label>Test prime: <input type="number" value={primeTestNum} onChange={(e) => setPrimeTestNum(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>a: <input type="number" value={quadA} onChange={(e) => setQuadA(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>b: <input type="number" value={quadB} onChange={(e) => setQuadB(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
              <label>c: <input type="number" value={quadC} onChange={(e) => setQuadC(Number(e.target.value))} className="terminal-input w-full px-2 py-1 rounded" /></label>
            </div>
            <div className="text-[11px] text-[var(--accent-amber)]">
              {(() => {
                const n = Math.floor(Math.abs(primeTestNum));
                let primeLabel = 'N/A';
                if (!Number.isFinite(n) || n > 1e12) {
                  primeLabel = 'Input too large (max 1e12)';
                } else {
                  let isPrime = n >= 2;
                  for (let i = 2; i * i <= n; i += 1) if (n % i === 0) { isPrime = false; break; }
                  primeLabel = isPrime ? 'YES' : 'NO';
                }
                const disc = quadB * quadB - 4 * quadA * quadC;
                const roots = quadA === 0 ? 'a≠0' : disc >= 0
                  ? `${((-quadB + Math.sqrt(disc)) / (2 * quadA)).toFixed(3)}, ${((-quadB - Math.sqrt(disc)) / (2 * quadA)).toFixed(3)}`
                  : 'Complex roots';
                return `Prime(${Number.isFinite(n) ? n : '?'}): ${primeLabel} | Quadratic Roots: ${roots}`;
              })()}
            </div>
          </div>
        </div>
      )}

      {tab === 'time' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="text-[var(--accent-emerald)]">POMODORO / COUNTDOWN &amp; STOPWATCH</div>
            <div className="flex items-center justify-between terminal-elevated p-3 rounded">
              <span className="text-2xl font-bold text-[var(--accent-emerald-bright)]">
                {String(Math.floor(timerSec / 60)).padStart(2, '0')}:{String(timerSec % 60).padStart(2, '0')}
              </span>
              <div className="flex gap-2">
                <button type="button" onClick={() => setTimerRunning((r) => !r)} className="terminal-btn-primary px-3 py-1 rounded cursor-pointer">
                  {timerRunning ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button type="button" onClick={() => { setTimerRunning(false); setTimerSec(defaultTimerSec); timerDoneRef.current = false; }} className="terminal-btn-secondary px-2.5 py-1 rounded cursor-pointer">
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between terminal-elevated p-3 rounded">
              <span className="text-lg font-bold">{(swMs / 1000).toFixed(2)}s</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => setSwRunning((r) => !r)} className="terminal-btn-secondary px-2.5 py-1 rounded cursor-pointer">{swRunning ? 'STOP' : 'START'}</button>
                <button type="button" onClick={() => setLaps((l) => [`Lap ${l.length + 1}: ${(swMs / 1000).toFixed(2)}s`, ...l])} className="terminal-btn-secondary px-2.5 py-1 rounded cursor-pointer">LAP</button>
                <button type="button" onClick={() => { setSwRunning(false); setSwMs(0); setLaps([]); }} className="terminal-btn-secondary px-2.5 py-1 rounded cursor-pointer">RST</button>
              </div>
            </div>
            {laps.length > 0 && <div className="text-[11px] text-[var(--text-secondary)]">{laps.join(' | ')}</div>}
          </div>

          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="text-[var(--accent-emerald)]">World clock &amp; date difference</div>
            <div className="grid grid-cols-2 gap-2">
              {['UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo', 'Asia/Kolkata'].map((tz) => (
                <div key={tz} className="terminal-elevated p-2 rounded">
                  <div className="text-[10px] text-[var(--text-muted)]">{tz}</div>
                  <div>{new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(clockTick))}</div>
                </div>
              ))}
            </div>
            <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex flex-wrap gap-2">
                <input type="date" value={dateA} onChange={(e) => setDateA(e.target.value)} aria-label="Start date" className="terminal-input px-2 py-1 rounded" />
                <input type="date" value={dateB} onChange={(e) => setDateB(e.target.value)} aria-label="End date" className="terminal-input px-2 py-1 rounded" />
              </div>
              {dateDiff.ok ? (
                <div className="grid grid-cols-2 gap-2">
                  <div className="terminal-elevated p-2 rounded">
                    <div className="text-[10px] text-[var(--text-muted)]">Calendar days</div>
                    <div className="font-bold text-[var(--accent-emerald)]">{dateDiff.days} {dateDiff.days === 1 ? 'day' : 'days'}</div>
                  </div>
                  <div className="terminal-elevated p-2 rounded">
                    <div className="text-[10px] text-[var(--text-muted)]">Weeks</div>
                    <div className="font-bold text-[var(--text-primary)]">
                      {dateDiff.weeks} {dateDiff.weeks === 1 ? 'wk' : 'wks'}
                      {dateDiff.remainderDays > 0 ? `, ${dateDiff.remainderDays} d` : ''}
                    </div>
                  </div>
                  <div className="terminal-elevated p-2 rounded">
                    <div className="text-[10px] text-[var(--text-muted)]">Weekdays (Mon–Fri)</div>
                    <div className="font-bold text-[var(--text-primary)]">{dateDiff.weekdays}</div>
                  </div>
                  <div className="terminal-elevated p-2 rounded">
                    <div className="text-[10px] text-[var(--text-muted)]">Months</div>
                    <div className="font-bold text-[var(--text-primary)]">
                      {dateDiff.months} {dateDiff.months === 1 ? 'mo' : 'mos'}
                      {dateDiff.monthRemainderDays > 0 ? `, ${dateDiff.monthRemainderDays} d` : ''}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-2 rounded border border-[var(--accent-amber)] bg-[var(--accent-amber-dim)] text-[var(--accent-amber)]">
                  {dateDiff.message}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2 items-center pt-1">
              <span>Birth date:</span>
              <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} aria-label="Birth date" className="terminal-input px-2 py-1 rounded" />
              <span className="text-[var(--accent-emerald)]">
                {ageYears !== null ? `Age: ${ageYears} yrs` : 'Enter a valid birth date'}
              </span>
            </div>
          </div>
        </div>
      )}

      {tab === 'random' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <select value={diceSides} onChange={(e) => setDiceSides(Number(e.target.value))} className="terminal-input px-2.5 py-1.5 rounded">
                {[4, 6, 8, 10, 12, 20, 100].map((s) => <option key={s} value={s}>D{s}</option>)}
              </select>
              <button
                type="button"
                onClick={() => {
                  const arr = new Uint32Array(1);
                  crypto.getRandomValues(arr);
                  const roll = (arr[0] % diceSides) + 1;
                  setDiceLog((l) => [`D${diceSides} -> ${roll}`, ...l.slice(0, 14)]);
                }}
                className="terminal-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>Roll d{diceSides}</span>
              </button>
            </div>
            <div className="space-y-1">{diceLog.map((d, i) => <div key={i} className="text-[var(--accent-emerald-bright)]">{d}</div>)}</div>
          </div>

          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <textarea rows={5} value={pickerItems} onChange={(e) => setPickerItems(e.target.value)} className="terminal-input w-full p-2.5 rounded" />
            <button
              type="button"
              onClick={() => {
                const items = pickerItems.split('\n').map((s) => s.trim()).filter(Boolean);
                if (items.length > 0) setPickedWinner(items[Math.floor(Math.random() * items.length)]);
              }}
              className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer"
            >
              Pick random item
            </button>
            {pickedWinner && <div className="p-2 rounded bg-[var(--accent-amber-dim)] text-[var(--accent-amber)]">WINNER: {pickedWinner}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
