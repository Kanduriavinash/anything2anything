import { useEffect, useMemo, useRef, useState } from 'react';
import * as yaml from 'js-yaml';
import { Play, Send } from 'lucide-react';
import { CodeBlock } from '../../components/common/CodeBlock';
import { downloadBlob } from '../../utils/download';

type DevNetTab = 'http' | 'url' | 'net' | 'format' | 'playground' | 'git' | 'sys';

function resolveTab(mode: string): DevNetTab {
  if (['http', 'curl-gen', 'curl-conv', 'fetch-gen', 'axios-gen', 'httpie-gen'].includes(mode)) return 'http';
  if (['url-parser', 'url-cleaner', 'utm-cleaner', 'query-builder', 'query-parser', 'utm-builder', 'github-url'].includes(mode)) return 'url';
  if (['subnet', 'cidr-split', 'ip-range-cidr', 'ipv6', 'ip-conv'].includes(mode)) return 'net';
  if (['sql-fmt', 'sql-min', 'sql-insert', 'sql-in', 'yaml-fmt', 'xml-fmt', 'xml-val', 'html-fmt', 'html-min', 'css-fmt', 'css-min'].includes(mode)) return 'format';
  if (['html-play', 'css-play', 'js-play', 'code-image'].includes(mode)) return 'playground';
  if (['git', 'gitignore', 'commit', 'branch', 'semver-calc', 'semver-parse', 'chmod', 'timestamp', 'cron', 'ascii-table'].includes(mode)) return 'git';
  return 'sys';
}

function ipToInt(ip: string): number {
  return ip.split('.').reduce((acc, oct) => ((acc << 8) + (parseInt(oct, 10) & 255)) >>> 0, 0);
}
function intToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

export function DevNetCodeEngine({ mode }: { mode: string }) {
  const [tab, setTab] = useState<DevNetTab>(() => resolveTab(mode));

  // HTTP & Code Gen
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'>('GET');
  const [httpUrl, setHttpUrl] = useState('https://httpbin.org/get?source=a2a');
  const [httpHeaders, setHttpHeaders] = useState('Accept: application/json');
  const [httpBody, setHttpBody] = useState('{\n  "local": true\n}');
  const [httpResp, setHttpResp] = useState('');
  const [curlPaste, setCurlPaste] = useState('curl -X POST https://api.example.com/v1/items -H "Authorization: Bearer tok" -d \'{"name":"demo"}\'');

  // URL / UTM
  const [rawUrl, setRawUrl] = useState('https://example.com/launch?utm_source=x&utm_medium=social&ref=home&fbclid=12345');
  const [utmSource, setUtmSource] = useState('newsletter');
  const [utmMedium, setUtmMedium] = useState('email');
  const [utmCampaign, setUtmCampaign] = useState('launch_v1');

  // Subnet / IP
  const [cidrInput, setCidrInput] = useState('192.168.10.0/24');
  const [splitPrefix, setSplitPrefix] = useState(26);
  const [rangeStartIp, setRangeStartIp] = useState('192.168.10.0');
  const [rangeEndIp, setRangeEndIp] = useState('192.168.10.255');
  const [ipv6Input, setIpv6Input] = useState('2001:0db8:0000:0000:0000:ff00:0042:8329');

  // Formatters
  const [fmtKind, setFmtKind] = useState(mode.startsWith('sql') ? 'sql' : mode.startsWith('yaml') ? 'yaml' : mode.startsWith('xml') ? 'xml' : mode.startsWith('css') ? 'css' : 'html');
  const [fmtInput, setFmtInput] = useState('SELECT id, name, role FROM users WHERE active = 1 ORDER BY created_at DESC;');

  // Playground / Code-to-Image
  const [playHtml, setPlayHtml] = useState('<div style="font-family:monospace;color:#10b981;background:#070a0e;padding:24px;border:1px solid #10b981">\n  <h2>anything2anything Live Sandbox</h2>\n  <p id="out"></p>\n</div>');
  const [playJs, setPlayJs] = useState('console.log("Sandboxed JS running at", new Date().toISOString());\ndocument.getElementById("out").textContent = "Computed 2^10 = " + (2 ** 10);');
  const [playLogs, setPlayLogs] = useState<string[]>([]);
  const codeImgRef = useRef<HTMLCanvasElement>(null);

  // Git / SemVer / Chmod / Cron / Timestamp
  const [chmodOctal, setChmodOctal] = useState(0o755);
  const [epochSec, setEpochSec] = useState(Math.floor(Date.now() / 1000));
  const [cronExpr, setCronExpr] = useState('*/15 9-17 * * 1-5');
  const [semverStr, setSemverStr] = useState('2.4.1');
  const [commitType, setCommitType] = useState('feat');
  const [commitScope, setCommitScope] = useState('pdf-studio');
  const [commitMsg, setCommitMsg] = useState('add bates numbering watermark option');
  const [branchTicket, setBranchTicket] = useState('A2A-142');
  const [branchTitle, setBranchTitle] = useState('Add Batch WebP Optimizer');
  const [githubUrlInput, setGithubUrlInput] = useState('https://github.com/vercel/next.js/blob/canary/package.json');
  const [gitIgnoreStack, setGitIgnoreStack] = useState<string[]>(['Node', 'TypeScript', 'macOS', 'Windows']);

  // Diagnostics / Keyboard / Ref
  const [lastKey, setLastKey] = useState<{ key: string; code: string; keyCode: number; mods: string } | null>(null);
  const [refFilter, setRefFilter] = useState('');

  useEffect(() => {
    setTab(resolveTab(mode));
  }, [mode]);

  useEffect(() => {
    if (tab !== 'sys' && mode !== 'keyboard') return;
    const onKey = (e: KeyboardEvent) => {
      const mods = [e.ctrlKey && 'Ctrl', e.metaKey && 'Meta', e.altKey && 'Alt', e.shiftKey && 'Shift'].filter(Boolean).join('+') || 'None';
      setLastKey({ key: e.key, code: e.code, keyCode: e.keyCode, mods });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, mode]);

  const sendLiveHttp = async () => {
    const start = performance.now();
    setHttpResp('Sending request from browser...');
    try {
      const hdrs: Record<string, string> = {};
      httpHeaders.split('\n').forEach((line) => {
        const idx = line.indexOf(':');
        if (idx > 0) hdrs[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      });
      const res = await fetch(httpUrl, {
        method,
        headers: hdrs,
        body: method !== 'GET' ? httpBody : undefined,
      });
      const body = await res.text();
      const ms = Math.round(performance.now() - start);
      setHttpResp(`STATUS: ${res.status} ${res.statusText} (${ms} ms)\n\n${body}`);
    } catch (err) {
      setHttpResp(
        `NETWORK / CORS BLOCKED: ${err instanceof Error ? err.message : 'Request failed'}\n(Note: Browser fetch enforces target CORS headers.)`
      );
    }
  };

  const generatedSnippets = useMemo(() => {
    const curl = `curl -X ${method} "${httpUrl}"${
      httpHeaders.trim()
        ? ' ' + httpHeaders.split('\n').filter(Boolean).map((h) => `-H "${h.trim()}"`).join(' ')
        : ''
    }${method !== 'GET' ? ` -d '${httpBody.replace(/\n/g, '')}'` : ''}`;
    const fetchCode = `const res = await fetch("${httpUrl}", {\n  method: "${method}",\n  headers: { ${httpHeaders
      .split('\n')
      .filter((l) => l.includes(':'))
      .map((l) => {
        const [k, ...v] = l.split(':');
        return `${JSON.stringify(k.trim())}: ${JSON.stringify(v.join(':').trim())}`;
      })
      .join(', ')} }${method !== 'GET' ? `,\n  body: ${JSON.stringify(httpBody)}` : ''}\n});\nconsole.log(await res.json());`;
    return `${curl}\n\n// --- JavaScript Fetch ---\n${fetchCode}\n\n# --- HTTPie ---\nhttp ${method} "${httpUrl}"`;
  }, [method, httpUrl, httpHeaders, httpBody]);

  const parsedUrlInfo = useMemo(() => {
    try {
      const u = new URL(rawUrl);
      const clean = new URL(rawUrl);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid', 'igshid'].forEach((p) =>
        clean.searchParams.delete(p)
      );
      const utmBuilt = new URL(clean.toString());
      if (utmSource) utmBuilt.searchParams.set('utm_source', utmSource);
      if (utmMedium) utmBuilt.searchParams.set('utm_medium', utmMedium);
      if (utmCampaign) utmBuilt.searchParams.set('utm_campaign', utmCampaign);

      return {
        protocol: u.protocol,
        host: u.host,
        pathname: u.pathname,
        params: Object.fromEntries(u.searchParams.entries()),
        cleanedUrl: clean.toString(),
        utmUrl: utmBuilt.toString(),
      };
    } catch {
      return null;
    }
  }, [rawUrl, utmSource, utmMedium, utmCampaign]);

  const subnetInfo = useMemo(() => {
    const [ipPart, maskStr] = cidrInput.trim().split('/');
    const prefix = Math.max(0, Math.min(32, parseInt(maskStr ?? '24', 10) || 24));
    const ipInt = ipToInt(ipPart || '192.168.1.0');
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const net = (ipInt & mask) >>> 0;
    const bcast = (net | (~mask >>> 0)) >>> 0;
    const totalHosts = Math.pow(2, 32 - prefix);
    const usable = prefix >= 31 ? totalHosts : Math.max(0, totalHosts - 2);
    const ipv6Expanded = ipv6Input
      .split(':')
      .map((g) => g.padStart(4, '0'))
      .join(':');
    const cidrSubnets: string[] = [];
    if (splitPrefix > prefix && splitPrefix <= 32) {
      const step = Math.pow(2, 32 - splitPrefix);
      const count = Math.min(32, Math.pow(2, splitPrefix - prefix));
      for (let i = 0; i < count; i += 1) cidrSubnets.push(`${intToIp((net + i * step) >>> 0)}/${splitPrefix}`);
    }
    const rangeCidrs: string[] = [];
    let rs = ipToInt(rangeStartIp);
    const re = ipToInt(rangeEndIp);
    while (rs <= re && rangeCidrs.length < 32) {
      let maxSize = 32;
      while (maxSize > 0) {
        const maskCheck = (0xffffffff << (32 - (maxSize - 1))) >>> 0;
        if ((rs & maskCheck) >>> 0 !== rs) break;
        maxSize -= 1;
      }
      const xSize = 32 - Math.floor(Math.log2(re - rs + 1));
      const pfx = Math.max(maxSize, xSize);
      rangeCidrs.push(`${intToIp(rs)}/${pfx}`);
      rs = (rs + Math.pow(2, 32 - pfx)) >>> 0;
      if (rs === 0) break;
    }
    return {
      network: intToIp(net),
      broadcast: intToIp(bcast),
      netmask: intToIp(mask),
      firstHost: prefix >= 31 ? intToIp(net) : intToIp(net + 1),
      lastHost: prefix >= 31 ? intToIp(bcast) : intToIp(bcast - 1),
      usable,
      ipHex: '0x' + ipInt.toString(16).padStart(8, '0'),
      ipBin: ipInt.toString(2).padStart(32, '0').match(/.{8}/g)?.join('.') ?? '',
      ipv6Expanded,
      cidrSubnets,
      rangeCidrs,
    };
  }, [cidrInput, ipv6Input, splitPrefix, rangeStartIp, rangeEndIp]);

  const formattedCode = useMemo(() => {
    if (fmtKind === 'sql') {
      if (mode === 'sql-min') return fmtInput.replace(/--.*$/gm, '').replace(/\s+/g, ' ').trim();
      if (mode === 'sql-in') {
        const items = fmtInput.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
        return `WHERE id IN (${items.map((x) => (/^\d+$/.test(x) ? x : `'${x.replace(/'/g, "''")}'`)).join(', ')})`;
      }
      return fmtInput
        .replace(/\s+/g, ' ')
        .replace(/\b(SELECT|FROM|WHERE|JOIN|LEFT JOIN|INNER JOIN|GROUP BY|ORDER BY|HAVING|LIMIT|INSERT INTO|VALUES|UPDATE|SET)\b/gi, '\n$1')
        .trim();
    }
    if (fmtKind === 'yaml') {
      try {
        return yaml.dump(yaml.load(fmtInput), { indent: 2 });
      } catch (e) {
        return `YAML Error: ${e instanceof Error ? e.message : 'Invalid YAML'}`;
      }
    }
    if (fmtKind === 'xml') {
      const parsed = new DOMParser().parseFromString(fmtInput, 'application/xml');
      const err = parsed.querySelector('parsererror');
      if (err) return `XML Invalid: ${err.textContent}`;
      return fmtInput.replace(/>\s*</g, '>\n<');
    }
    if (fmtKind === 'css') {
      return mode === 'css-min'
        ? fmtInput.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim()
        : fmtInput.replace(/\{/g, ' {\n  ').replace(/;/g, ';\n  ').replace(/\}/g, '\n}\n');
    }
    return mode === 'html-min'
      ? fmtInput.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').trim()
      : fmtInput.replace(/>\s*</g, '>\n<');
  }, [fmtKind, fmtInput, mode]);

  const drawCodeToCanvas = () => {
    const c = codeImgRef.current;
    if (!c) return;
    const lines = (playJs || playHtml).split('\n').slice(0, 30);
    c.width = 920;
    c.height = Math.max(240, 120 + lines.length * 22);
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, '#042f2e');
    grad.addColorStop(1, '#10b981');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#070a0e';
    ctx.beginPath();
    ctx.roundRect(40, 40, c.width - 80, c.height - 80, 12);
    ctx.fill();
    ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(64 + i * 18, 64, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#34d399';
    ctx.font = '15px monospace';
    lines.forEach((l, i) => ctx.fillText(l, 64, 102 + i * 22));
    c.toBlob((b) => b && downloadBlob(b, 'code-snippet.png'), 'image/png');
  };

  const sandboxSrcDoc = useMemo(() => {
    return `<!doctype html><html><body>${playHtml}<script>
      const origLog = console.log;
      console.log = (...args) => { parent.postMessage({ a2aLog: args.map(String).join(' ') }, '*'); origLog(...args); };
      try { ${playJs} } catch (e) { console.log('ERROR: ' + e.message); }
    </script></body></html>`;
  }, [playHtml, playJs]);

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data && typeof e.data.a2aLog === 'string') {
        setPlayLogs((prev) => [...prev.slice(-20), e.data.a2aLog]);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  const cronSummary = useMemo(() => {
    const parts = cronExpr.trim().split(/\s+/);
    if (parts.length !== 5) return 'Enter 5-field cron: min hour dom month dow';
    const [m, h, dom, mon, dow] = parts;
    return `Minute: ${m} | Hour: ${h} | DayOfMonth: ${dom} | Month: ${mon} | DayOfWeek: ${dow}`;
  }, [cronExpr]);

  const STATUS_CODES = [
    ['200', 'OK — Standard success'],
    ['201', 'Created — Resource created'],
    ['204', 'No Content — Success, empty body'],
    ['301', 'Moved Permanently'],
    ['304', 'Not Modified — Cached'],
    ['400', 'Bad Request — Invalid payload'],
    ['401', 'Unauthorized — Auth missing/invalid'],
    ['403', 'Forbidden — Access denied'],
    ['404', 'Not Found'],
    ['429', 'Too Many Requests — Rate limited'],
    ['500', 'Internal Server Error'],
    ['502', 'Bad Gateway'],
    ['503', 'Service Unavailable'],
  ];

  return (
    <div className="space-y-4 font-mono text-xs">
      <div className="flex flex-wrap gap-1.5 p-2 terminal-panel rounded-lg text-[11px]">
        {(
          [
            ['http', 'HTTP & cURL'],
            ['url', 'URL & UTM'],
            ['net', 'Subnet & IP'],
            ['format', 'SQL / YAML / XML / CSS'],
            ['playground', 'Sandbox & Code2Img'],
            ['git', 'Git / SemVer / Chmod / Cron'],
            ['sys', 'Status / MIME / Keys / Info'],
          ] as Array<[DevNetTab, string]>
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

      {tab === 'http' && (
        <div className="space-y-4">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              <select value={method} onChange={(e) => setMethod(e.target.value as typeof method)} className="terminal-input px-2.5 py-2 rounded">
                {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <input value={httpUrl} onChange={(e) => setHttpUrl(e.target.value)} className="terminal-input flex-1 min-w-60 px-3 py-2 rounded" />
              <button type="button" onClick={() => void sendLiveHttp()} className="terminal-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded cursor-pointer">
                <Send className="w-3.5 h-3.5" />
                <span>SEND_REQUEST</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <textarea rows={3} value={httpHeaders} onChange={(e) => setHttpHeaders(e.target.value)} placeholder="Headers (Key: Value)" className="terminal-input p-2.5 rounded" />
              <textarea rows={3} value={httpBody} onChange={(e) => setHttpBody(e.target.value)} placeholder="JSON Body" className="terminal-input p-2.5 rounded" />
            </div>
            <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap gap-2">
              <input value={curlPaste} onChange={(e) => setCurlPaste(e.target.value)} className="terminal-input flex-1 px-2.5 py-1.5 rounded" />
              <button
                type="button"
                onClick={() => {
                  const urlM = curlPaste.match(/https?:\/\/[^\s'"]+/);
                  const methM = curlPaste.match(/-X\s+(\w+)/i);
                  if (urlM) setHttpUrl(urlM[0]);
                  if (methM) setMethod(methM[1].toUpperCase() as typeof method);
                }}
                className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer"
              >
                PARSE_CURL
              </button>
            </div>
          </div>
          {httpResp && <CodeBlock title="HTTP_RESPONSE" value={httpResp} filename="response.txt" />}
          <CodeBlock title="GENERATED_CURL_FETCH_HTTPIE" value={generatedSnippets} filename="request-snippets.txt" />
        </div>
      )}

      {tab === 'url' && (
        <div className="terminal-panel rounded-lg p-4 space-y-3">
          <input value={rawUrl} onChange={(e) => setRawUrl(e.target.value)} className="terminal-input w-full px-3 py-2 rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input value={utmSource} onChange={(e) => setUtmSource(e.target.value)} placeholder="utm_source" className="terminal-input px-2.5 py-1.5 rounded" />
            <input value={utmMedium} onChange={(e) => setUtmMedium(e.target.value)} placeholder="utm_medium" className="terminal-input px-2.5 py-1.5 rounded" />
            <input value={utmCampaign} onChange={(e) => setUtmCampaign(e.target.value)} placeholder="utm_campaign" className="terminal-input px-2.5 py-1.5 rounded" />
          </div>
          {parsedUrlInfo && (
            <CodeBlock
              title="PARSED_&_CLEANED_URLS"
              value={JSON.stringify(parsedUrlInfo, null, 2)}
              filename="url-parsed.json"
            />
          )}
        </div>
      )}

      {tab === 'net' && (
        <div className="terminal-panel rounded-lg p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label>IPv4 CIDR: <input value={cidrInput} onChange={(e) => setCidrInput(e.target.value)} className="terminal-input w-full px-2.5 py-1.5 rounded mt-1" /></label>
            <label>SPLIT_TO_PREFIX (/N): <input type="number" min={1} max={32} value={splitPrefix} onChange={(e) => setSplitPrefix(Number(e.target.value))} className="terminal-input w-full px-2.5 py-1.5 rounded mt-1" /></label>
            <label>IPv6 Address: <input value={ipv6Input} onChange={(e) => setIpv6Input(e.target.value)} className="terminal-input w-full px-2.5 py-1.5 rounded mt-1" /></label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label>RANGE START IP: <input value={rangeStartIp} onChange={(e) => setRangeStartIp(e.target.value)} className="terminal-input w-full px-2.5 py-1.5 rounded mt-1" /></label>
            <label>RANGE END IP: <input value={rangeEndIp} onChange={(e) => setRangeEndIp(e.target.value)} className="terminal-input w-full px-2.5 py-1.5 rounded mt-1" /></label>
          </div>
          <CodeBlock title="SUBNET_&_IP_CALCULATIONS" value={JSON.stringify(subnetInfo, null, 2)} filename="subnet.json" />
        </div>
      )}

      {tab === 'format' && (
        <div className="space-y-3">
          <div className="terminal-panel rounded-lg p-3 flex flex-wrap gap-2">
            <select value={fmtKind} onChange={(e) => setFmtKind(e.target.value)} className="terminal-input px-2.5 py-1.5 rounded">
              <option value="sql">SQL</option>
              <option value="yaml">YAML</option>
              <option value="xml">XML</option>
              <option value="html">HTML</option>
              <option value="css">CSS</option>
            </select>
          </div>
          <textarea rows={6} value={fmtInput} onChange={(e) => setFmtInput(e.target.value)} className="terminal-input w-full p-3 rounded" />
          <CodeBlock title="FORMATTED_CODE" value={formattedCode} filename={`formatted.${fmtKind}`} />
        </div>
      )}

      {tab === 'playground' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <textarea rows={7} value={playHtml} onChange={(e) => setPlayHtml(e.target.value)} className="terminal-input p-3 rounded" placeholder="HTML/CSS" />
            <textarea rows={7} value={playJs} onChange={(e) => setPlayJs(e.target.value)} className="terminal-input p-3 rounded" placeholder="JavaScript" />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setPlayLogs([])} className="terminal-btn-primary inline-flex items-center gap-1 px-3 py-1.5 rounded cursor-pointer"><Play className="w-3.5 h-3.5" /><span>CLEAR_LOGS</span></button>
            <button type="button" onClick={drawCodeToCanvas} className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer">EXPORT_CODE_TO_IMAGE_PNG</button>
          </div>
          <iframe title="Sandbox" sandbox="allow-scripts" srcDoc={sandboxSrcDoc} className="w-full h-44 rounded border border-[var(--border-subtle)] bg-[#070a0e]" />
          <CodeBlock title="SANDBOX_CONSOLE" value={playLogs.join('\n')} filename="console.log" />
          <canvas ref={codeImgRef} className="hidden" />
        </div>
      )}

      {tab === 'git' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="terminal-panel rounded-lg p-4 space-y-2">
            <div className="text-[var(--accent-emerald)]">CHMOD ({chmodOctal.toString(8).padStart(3, '0')})</div>
            <div className="grid grid-cols-3 gap-2">
              {(['Owner', 'Group', 'Other'] as const).map((role, rIdx) => {
                const shift = (2 - rIdx) * 3;
                return (
                  <div key={role} className="terminal-elevated p-2 rounded space-y-1">
                    <div className="text-[11px]">{role}</div>
                    {[['Read', 4], ['Write', 2], ['Exec', 1]].map(([lbl, bit]) => {
                      const mask = Number(bit) << shift;
                      return (
                        <label key={String(lbl)} className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={(chmodOctal & mask) !== 0}
                            onChange={() => setChmodOctal((v) => v ^ mask)}
                          />
                          <span>{lbl}</span>
                        </label>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <div className="pt-2 text-[var(--accent-amber)]">chmod {chmodOctal.toString(8).padStart(3, '0')} file.sh</div>
          </div>

          <div className="terminal-panel rounded-lg p-4 space-y-2">
            <div className="text-[var(--accent-emerald)]">UNIX_TIMESTAMP &amp; CRON</div>
            <input type="number" value={epochSec} onChange={(e) => setEpochSec(Number(e.target.value))} className="terminal-input w-full px-2.5 py-1.5 rounded" />
            <div className="text-[var(--text-secondary)]">ISO: {new Date(epochSec * 1000).toISOString()}</div>
            <input value={cronExpr} onChange={(e) => setCronExpr(e.target.value)} className="terminal-input w-full px-2.5 py-1.5 rounded mt-2" />
            <div className="text-[var(--accent-amber)]">{cronSummary}</div>
          </div>

          <div className="terminal-panel rounded-lg p-4 space-y-2">
            <div className="text-[var(--accent-emerald)]">SEMVER &amp; CONVENTIONAL_COMMIT</div>
            <div className="flex gap-2">
              <input value={semverStr} onChange={(e) => setSemverStr(e.target.value)} className="terminal-input flex-1 px-2 py-1 rounded" />
              <button type="button" onClick={() => {
                const [a, b, c] = semverStr.split('.').map(Number);
                if (!Number.isNaN(a)) setSemverStr(`${a}.${b || 0}.${(c || 0) + 1}`);
              }} className="terminal-btn-secondary px-2 py-1 rounded">+PATCH</button>
              <button type="button" onClick={() => {
                const [a, b] = semverStr.split('.').map(Number);
                if (!Number.isNaN(a)) setSemverStr(`${a}.${(b || 0) + 1}.0`);
              }} className="terminal-btn-secondary px-2 py-1 rounded">+MINOR</button>
            </div>
            <div className="flex gap-2 pt-2">
              <select value={commitType} onChange={(e) => setCommitType(e.target.value)} className="terminal-input px-2 py-1 rounded">
                {['feat', 'fix', 'docs', 'refactor', 'test', 'chore'].map((t) => <option key={t}>{t}</option>)}
              </select>
              <input value={commitScope} onChange={(e) => setCommitScope(e.target.value)} className="terminal-input w-28 px-2 py-1 rounded" />
              <input value={commitMsg} onChange={(e) => setCommitMsg(e.target.value)} className="terminal-input flex-1 px-2 py-1 rounded" />
            </div>
            <div className="text-[var(--accent-emerald-bright)]">{commitType}({commitScope}): {commitMsg}</div>
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
              <div className="text-[var(--accent-amber)]">BRANCH_SLUG &amp; GITHUB_URL_PARSER</div>
              <div className="flex gap-2">
                <input value={branchTicket} onChange={(e) => setBranchTicket(e.target.value)} className="terminal-input w-24 px-2 py-1 rounded" />
                <input value={branchTitle} onChange={(e) => setBranchTitle(e.target.value)} className="terminal-input flex-1 px-2 py-1 rounded" />
              </div>
              <div className="text-[var(--text-secondary)]">
                git checkout -b {commitType}/{branchTicket.toLowerCase()}-{branchTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}
              </div>
              <input value={githubUrlInput} onChange={(e) => setGithubUrlInput(e.target.value)} className="terminal-input w-full px-2 py-1 rounded" />
              <div className="text-[11px] text-[var(--text-secondary)] break-all">
                {(() => {
                  const m = githubUrlInput.match(/github\.com\/([^/]+)\/([^/]+)(?:\/(?:blob|tree)\/([^/]+)\/(.*))?/);
                  return m ? `Owner: ${m[1]} | Repo: ${m[2]} | Ref: ${m[3] ?? 'main'} | Raw: https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3] ?? 'main'}/${m[4] ?? ''}` : 'Paste GitHub URL';
                })()}
              </div>
            </div>
          </div>

          <div className="terminal-panel rounded-lg p-4 space-y-2">
            <div className="text-[var(--accent-emerald)]">.GITIGNORE_COMPOSER</div>
            <div className="flex flex-wrap gap-2">
              {['Node', 'Python', 'TypeScript', 'macOS', 'Windows'].map((s) => (
                <label key={s} className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={gitIgnoreStack.includes(s)} onChange={() => setGitIgnoreStack((prev) => prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s])} />
                  <span>{s}</span>
                </label>
              ))}
            </div>
            <pre className="p-2 bg-[var(--bg-input)] rounded text-[11px] text-[var(--text-secondary)]">
              {[
                gitIgnoreStack.includes('Node') && 'node_modules/\ndist/\n.env*',
                gitIgnoreStack.includes('Python') && '__pycache__/\n*.pyc\n.venv/',
                gitIgnoreStack.includes('TypeScript') && '*.tsbuildinfo',
                gitIgnoreStack.includes('macOS') && '.DS_Store',
                gitIgnoreStack.includes('Windows') && 'Thumbs.db',
              ].filter(Boolean).join('\n')}
            </pre>
          </div>
        </div>
      )}

      {tab === 'sys' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="terminal-panel rounded-lg p-4 space-y-2">
            <div className="text-[var(--accent-emerald)]">LIVE_KEYBOARD_TESTER (PRESS ANY KEY)</div>
            <div className="p-4 rounded bg-[var(--bg-input)] border border-[var(--border-subtle)] text-center">
              {lastKey ? `${lastKey.key} | code=${lastKey.code} | keyCode=${lastKey.keyCode} | mods=${lastKey.mods}` : 'Press any key on your keyboard...'}
            </div>
            <div className="pt-2 text-[var(--accent-amber)]">BROWSER_CAPABILITIES</div>
            <div className="text-[var(--text-secondary)] space-y-1">
              <div>User-Agent: {navigator.userAgent}</div>
              <div>Viewport: {window.innerWidth}×{window.innerHeight} · DPR {window.devicePixelRatio}</div>
              <div>CPU Cores: {navigator.hardwareConcurrency ?? 'N/A'} · Language: {navigator.language}</div>
            </div>
          </div>

          <div className="terminal-panel rounded-lg p-4 space-y-2">
            <input value={refFilter} onChange={(e) => setRefFilter(e.target.value)} placeholder="Filter HTTP status, MIME types, Headers, or ASCII..." className="terminal-input w-full px-2.5 py-1.5 rounded" />
            <div className="max-h-64 overflow-auto divide-y divide-[var(--border-subtle)]">
              {[
                ...STATUS_CODES,
                ['.webp', 'image/webp — Modern web image'],
                ['.svg', 'image/svg+xml — Scalable vector'],
                ['.pdf', 'application/pdf — Portable Document'],
                ['.json', 'application/json — JSON data'],
                ['.wasm', 'application/wasm — WebAssembly'],
                ['Content-Security-Policy', 'Header — Mitigate XSS/injection'],
                ['Strict-Transport-Security', 'Header — Enforce HTTPS'],
                ['Access-Control-Allow-Origin', 'Header — CORS origin policy'],
                ['ASCII 65..90', 'A–Z (0x41–0x5A) | 97..122: a–z | 48..57: 0–9'],
                ['git rebase -i HEAD~3', 'Interactive squash/reword last 3 commits'],
                ['git bisect start', 'Binary search commit introducing bug'],
              ]
                .filter(([c, d]) => `${c} ${d}`.toLowerCase().includes(refFilter.toLowerCase()))
                .map(([c, d]) => (
                  <div key={c} className="py-1.5 flex justify-between gap-3">
                    <span className="text-[var(--accent-emerald)] shrink-0">{c}</span>
                    <span className="text-[var(--text-secondary)] text-right">{d}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
