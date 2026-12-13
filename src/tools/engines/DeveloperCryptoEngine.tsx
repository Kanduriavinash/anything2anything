import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, ShieldCheck, Volume2 } from 'lucide-react';
import { CodeBlock } from '../../components/common/CodeBlock';
import { crc32, md5Bytes, shaDigestHex } from '../../utils/hashUtils';
import { useTextHandoff } from '../../utils/useToolHandoff';

type DevCryptoTab = 'jwt' | 'hash' | 'encoders' | 'unicode' | 'ids';

function resolveCryptoTab(mode: string): DevCryptoTab {
  if (mode.startsWith('jwt')) return 'jwt';
  if (mode === 'hash') return 'hash';
  if (mode === 'uuid' || mode === 'nanoid') return 'ids';
  if (mode === 'unicode-inspector' || mode === 'codepoint' || mode === 'unicode') return 'unicode';
  return 'encoders';
}

const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhMmEtZGV2LTAxIiwibmFtZSI6ImFueXRoaW5nMmFueXRoaW5nIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzM1Njg5NjAwfQ.demoSignatureReplaceWithVerifySecret';

function b64UrlEncodeBytes(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function b64UrlDecodeStr(s: string): string {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  const norm = s.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(norm);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function encodeBase32(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

function decodeBase32(str: string): string {
  const clean = str.toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new TextDecoder().decode(new Uint8Array(out));
}

const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--',
  '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
};

export function DeveloperCryptoEngine({ mode }: { mode: string }) {
  const [tab, setTab] = useState<DevCryptoTab>(() => resolveCryptoTab(mode));
  const [textInput, setTextInput] = useState('anything2anything // local workbench');

  // JWT
  const [jwtToken, setJwtToken] = useState(SAMPLE_JWT);
  const [jwtSecret, setJwtSecret] = useState('my-local-secret');
  const [jwtVerifyStatus, setJwtVerifyStatus] = useState<'unchecked' | 'valid' | 'invalid'>('unchecked');
  const [jwtPayloadEdit, setJwtPayloadEdit] = useState('{\n  "sub": "user-42",\n  "role": "developer",\n  "exp": 1893456000\n}');

  // Hash
  const [hmacKey, setHmacKey] = useState('');
  const [hashes, setHashes] = useState({ md5: '', sha1: '', sha256: '', sha384: '', sha512: '', crc32: '', hmac256: '' });

  // Encoders
  const [encKind, setEncKind] = useState<string>(mode);
  const [encDirection, setEncDirection] = useState<'encode' | 'decode'>(
    mode.endsWith('-decode') ? 'decode' : 'encode'
  );
  const [caesarShift, setCaesarShift] = useState(13);

  // IDs
  const [idCount, setIdCount] = useState(10);
  const [idType, setIdType] = useState<'uuid-v4' | 'uuid-v7' | 'nanoid'>(mode === 'nanoid' ? 'nanoid' : 'uuid-v4');
  const [idLength, setIdLength] = useState(21);
  const [generatedIds, setGeneratedIds] = useState<string[]>([]);

  useTextHandoff((txt) => {
    setTextInput(txt);
    if (txt.split('.').length === 3 && txt.startsWith('eyJ')) {
      setJwtToken(txt.trim());
      setTab('jwt');
    }
  });

  useEffect(() => {
    setTab(resolveCryptoTab(mode));
    setEncKind(mode);
    setEncDirection(mode.endsWith('-decode') ? 'decode' : 'encode');
  }, [mode]);

  // Compute hashes reactively
  useEffect(() => {
    const bytes = new TextEncoder().encode(textInput);
    void (async () => {
      const [sha1, sha256, sha384, sha512] = await Promise.all([
        shaDigestHex('SHA-1', bytes),
        shaDigestHex('SHA-256', bytes),
        shaDigestHex('SHA-384', bytes),
        shaDigestHex('SHA-512', bytes),
      ]);
      let hmac256 = '';
      if (hmacKey) {
        const key = await crypto.subtle.importKey(
          'raw',
          new TextEncoder().encode(hmacKey),
          { name: 'HMAC', hash: 'SHA-256' },
          false,
          ['sign']
        );
        const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, bytes));
        hmac256 = Array.from(sig).map((b) => b.toString(16).padStart(2, '0')).join('');
      }
      setHashes({
        md5: md5Bytes(bytes),
        sha1,
        sha256,
        sha384,
        sha512,
        crc32: crc32(bytes),
        hmac256,
      });
    })();
  }, [textInput, hmacKey]);

  const decodedJwt = useMemo(() => {
    const parts = jwtToken.trim().split('.');
    if (parts.length !== 3) return { error: 'JWT must have 3 dot-separated parts (header.payload.signature)' };
    try {
      const header = JSON.parse(b64UrlDecodeStr(parts[0]));
      const payload = JSON.parse(b64UrlDecodeStr(parts[1]));
      const exp = typeof payload.exp === 'number' ? new Date(payload.exp * 1000) : null;
      const expired = exp ? exp.getTime() < Date.now() : false;
      return { header, payload, sig: parts[2], exp, expired, error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Invalid Base64Url JSON in JWT' };
    }
  }, [jwtToken]);

  const verifyJwtHs256 = async () => {
    const parts = jwtToken.trim().split('.');
    if (parts.length !== 3 || !jwtSecret) return;
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(jwtSecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sig = new Uint8Array(
      await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${parts[0]}.${parts[1]}`))
    );
    const expected = b64UrlEncodeBytes(sig);
    setJwtVerifyStatus(expected === parts[2] ? 'valid' : 'invalid');
  };

  const signJwtHs256 = async () => {
    const h = b64UrlEncodeBytes(new TextEncoder().encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
    const pObj = JSON.parse(jwtPayloadEdit);
    const p = b64UrlEncodeBytes(new TextEncoder().encode(JSON.stringify(pObj)));
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(jwtSecret || 'secret'),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${h}.${p}`)));
    setJwtToken(`${h}.${p}.${b64UrlEncodeBytes(sig)}`);
    setJwtVerifyStatus('valid');
  };

  const encoderOutput = useMemo(() => {
    try {
      const bytes = new TextEncoder().encode(textInput);
      const dec = encDirection === 'decode';
      switch (encKind) {
        case 'url-encode':
        case 'url-decode':
          return dec ? decodeURIComponent(textInput) : encodeURIComponent(textInput);
        case 'html-encode':
        case 'html-decode': {
          if (dec) {
            const ta = document.createElement('textarea');
            ta.innerHTML = textInput;
            return ta.value;
          }
          return textInput
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
        }
        case 'hex-encode':
        case 'hex-decode': {
          if (dec) {
            const clean = textInput.replace(/[^0-9a-fA-F]/g, '');
            const arr = new Uint8Array(clean.length / 2);
            for (let i = 0; i < arr.length; i += 1) arr[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
            return new TextDecoder().decode(arr);
          }
          return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join(' ');
        }
        case 'binary': {
          if (dec) {
            const arr = textInput.trim().split(/\s+/).map((b) => parseInt(b, 2));
            return new TextDecoder().decode(new Uint8Array(arr));
          }
          return Array.from(bytes).map((b) => b.toString(2).padStart(8, '0')).join(' ');
        }
        case 'ascii': {
          if (dec) {
            return String.fromCharCode(...textInput.trim().split(/[\s,]+/).map(Number));
          }
          return Array.from(textInput).map((ch) => ch.charCodeAt(0)).join(' ');
        }
        case 'octal': {
          if (dec) {
            const arr = textInput.trim().split(/\s+/).map((o) => parseInt(o, 8));
            return new TextDecoder().decode(new Uint8Array(arr));
          }
          return Array.from(bytes).map((b) => b.toString(8).padStart(3, '0')).join(' ');
        }
        case 'base32':
          return dec ? decodeBase32(textInput) : encodeBase32(bytes);
        case 'rot13':
          return textInput.replace(/[a-zA-Z]/g, (c) => {
            const base = c <= 'Z' ? 65 : 97;
            return String.fromCharCode(((c.charCodeAt(0) - base + caesarShift) % 26) + base);
          });
        case 'morse': {
          if (dec) {
            const rev = Object.fromEntries(Object.entries(MORSE_MAP).map(([k, v]) => [v, k]));
            return textInput
              .split(' / ')
              .map((w) => w.split(' ').map((c) => rev[c] ?? '').join(''))
              .join(' ');
          }
          return textInput
            .toUpperCase()
            .split(' ')
            .map((w) => Array.from(w).map((ch) => MORSE_MAP[ch] ?? ch).join(' '))
            .join(' / ');
        }
        default: {
          if (dec) {
            const pad = textInput.length % 4 === 0 ? '' : '='.repeat(4 - (textInput.length % 4));
            const bin = atob(textInput.trim().replace(/-/g, '+').replace(/_/g, '/') + pad);
            return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
          }
          return btoa(String.fromCharCode(...bytes));
        }
      }
    } catch (err) {
      return `ERROR: ${err instanceof Error ? err.message : 'Conversion failed'}`;
    }
  }, [textInput, encKind, encDirection, caesarShift]);

  const unicodeRows = useMemo(() => {
    return Array.from(textInput).slice(0, 120).map((ch) => {
      const cp = ch.codePointAt(0) ?? 0;
      const utf8 = Array.from(new TextEncoder().encode(ch))
        .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
        .join(' ');
      return {
        char: ch === ' ' ? '␣ (SPACE)' : ch === '\n' ? '↵ (LF)' : ch,
        codePoint: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
        escape: cp <= 0xffff ? `\\u${cp.toString(16).padStart(4, '0')}` : `\\u{${cp.toString(16)}}`,
        utf8,
      };
    });
  }, [textInput]);

  const generateIds = () => {
    const out: string[] = [];
    const alpha = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-';
    for (let i = 0; i < Math.min(500, idCount); i += 1) {
      if (idType === 'uuid-v4') {
        out.push(crypto.randomUUID());
      } else if (idType === 'uuid-v7') {
        const ms = BigInt(Date.now());
        const b = crypto.getRandomValues(new Uint8Array(16));
        b[0] = Number((ms >> 40n) & 0xffn);
        b[1] = Number((ms >> 32n) & 0xffn);
        b[2] = Number((ms >> 24n) & 0xffn);
        b[3] = Number((ms >> 16n) & 0xffn);
        b[4] = Number((ms >> 8n) & 0xffn);
        b[5] = Number(ms & 0xffn);
        b[6] = (b[6] & 0x0f) | 0x70;
        b[8] = (b[8] & 0x3f) | 0x80;
        const hex = Array.from(b).map((x) => x.toString(16).padStart(2, '0')).join('');
        out.push(`${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`);
      } else {
        const rnd = crypto.getRandomValues(new Uint8Array(idLength));
        out.push(Array.from(rnd).map((x) => alpha[x % alpha.length]).join(''));
      }
    }
    setGeneratedIds(out);
  };

  useEffect(() => {
    if (tab === 'ids' && generatedIds.length === 0) generateIds();
  }, [tab]);

  const playMorseAudio = () => {
    const ctx = new AudioContext();
    let t = ctx.currentTime + 0.05;
    const dot = 0.07;
    for (const sym of encoderOutput) {
      if (sym === '.' || sym === '-') {
        const dur = sym === '.' ? dot : dot * 3;
        const osc = ctx.createOscillator();
        osc.frequency.value = 660;
        osc.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur);
        t += dur + dot;
      } else if (sym === ' ') {
        t += dot * 2.5;
      } else if (sym === '/') {
        t += dot * 4;
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5 p-2 terminal-panel rounded-lg font-mono text-[11px]">
        {(
          [
            ['jwt', 'JWT Decode & Sign'],
            ['hash', 'Hash & HMAC'],
            ['encoders', 'Base64 / URL / Hex / Morse'],
            ['unicode', 'Unicode Inspector'],
            ['ids', 'UUID v4/v7 & NanoID'],
          ] as Array<[DevCryptoTab, string]>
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

      {tab === 'jwt' && (
        <div className="space-y-4 font-mono text-xs">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <label className="block text-[11px] text-[var(--text-secondary)]">JWT_TOKEN</label>
            <textarea rows={3} value={jwtToken} onChange={(e) => { setJwtToken(e.target.value); setJwtVerifyStatus('unchecked'); }} className="terminal-input w-full p-2.5 rounded break-all" />
            <div className="flex flex-wrap items-center gap-2">
              <input value={jwtSecret} onChange={(e) => setJwtSecret(e.target.value)} placeholder="HS256 secret" className="terminal-input flex-1 min-w-48 px-2.5 py-1.5 rounded" />
              <button type="button" onClick={() => void verifyJwtHs256()} className="terminal-btn-primary inline-flex items-center gap-1 px-3 py-1.5 rounded cursor-pointer">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>VERIFY_HS256</span>
              </button>
              {jwtVerifyStatus !== 'unchecked' && (
                <span className={`px-2 py-1 rounded border ${jwtVerifyStatus === 'valid' ? 'border-[var(--accent-emerald)] text-[var(--accent-emerald)]' : 'border-[var(--accent-danger)] text-[var(--accent-danger)]'}`}>
                  {jwtVerifyStatus === 'valid' ? 'SIGNATURE VALID' : 'INVALID SIGNATURE'}
                </span>
              )}
            </div>
          </div>

          {decodedJwt.error ? (
            <div className="p-3 rounded border border-[var(--accent-danger)] text-[var(--accent-danger)] font-mono text-xs">{decodedJwt.error}</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <CodeBlock title="DECODED_HEADER" value={JSON.stringify(decodedJwt.header, null, 2)} filename="jwt-header.json" />
              <CodeBlock
                title={`DECODED_PAYLOAD ${decodedJwt.exp ? (decodedJwt.expired ? '(EXPIRED)' : `(VALID UNTIL ${decodedJwt.exp.toISOString()})`) : ''}`}
                value={JSON.stringify(decodedJwt.payload, null, 2)}
                filename="jwt-payload.json"
              />
            </div>
          )}

          <div className="terminal-panel rounded-lg p-4 space-y-2">
            <div className="text-[var(--accent-amber)]">SIGN_NEW_HS256_JWT</div>
            <textarea rows={4} value={jwtPayloadEdit} onChange={(e) => setJwtPayloadEdit(e.target.value)} className="terminal-input w-full p-2.5 rounded" />
            <button type="button" onClick={() => void signJwtHs256()} className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer">
              GENERATE_SIGNED_JWT
            </button>
          </div>
        </div>
      )}

      {tab === 'hash' && (
        <div className="terminal-panel rounded-lg p-4 space-y-4 font-mono text-xs">
          <textarea rows={4} value={textInput} onChange={(e) => setTextInput(e.target.value)} className="terminal-input w-full p-3 rounded" placeholder="Input text to hash..." />
          <input value={hmacKey} onChange={(e) => setHmacKey(e.target.value)} placeholder="Optional HMAC-SHA256 secret key..." className="terminal-input w-full px-3 py-1.5 rounded" />
          <div className="space-y-2">
            {(
              [
                ['CRC32', hashes.crc32],
                ['MD5', hashes.md5],
                ['SHA-1', hashes.sha1],
                ['SHA-256', hashes.sha256],
                ['SHA-384', hashes.sha384],
                ['SHA-512', hashes.sha512],
                ...(hashes.hmac256 ? [['HMAC-SHA256', hashes.hmac256]] : []),
              ] as Array<[string, string]>
            ).map(([label, val]) => (
              <div key={label} className="terminal-elevated p-2.5 rounded flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-[var(--accent-emerald)] shrink-0 w-28">{label}</span>
                <span className="text-[var(--text-primary)] break-all flex-1">{val}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'encoders' && (
        <div className="space-y-4 font-mono text-xs">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <select value={encKind} onChange={(e) => setEncKind(e.target.value)} className="terminal-input px-2.5 py-1.5 rounded">
                <option value="base64">Base64 (UTF-8)</option>
                <option value="url-encode">URL Percent Encoding</option>
                <option value="html-encode">HTML Entities</option>
                <option value="hex-encode">Hexadecimal</option>
                <option value="binary">Binary (8-bit)</option>
                <option value="ascii">ASCII Decimal Codes</option>
                <option value="octal">Octal</option>
                <option value="base32">Base32 (RFC 4648)</option>
                <option value="rot13">ROT13 / Caesar Cipher</option>
                <option value="morse">Morse Code</option>
              </select>
              <button
                type="button"
                onClick={() => setEncDirection((d) => (d === 'encode' ? 'decode' : 'encode'))}
                className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer uppercase"
              >
                MODE: {encDirection}
              </button>
              {encKind === 'rot13' && (
                <label>SHIFT: <input type="number" min={1} max={25} value={caesarShift} onChange={(e) => setCaesarShift(Number(e.target.value))} className="terminal-input w-16 px-2 py-1 rounded" /></label>
              )}
              {encKind === 'morse' && encDirection === 'encode' && (
                <button type="button" onClick={playMorseAudio} className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded cursor-pointer">
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>PLAY_MORSE</span>
                </button>
              )}
            </div>
            <textarea rows={5} value={textInput} onChange={(e) => setTextInput(e.target.value)} className="terminal-input w-full p-3 rounded" />
          </div>
          <CodeBlock title="CONVERTED_OUTPUT" value={encoderOutput} filename="encoded.txt" />
        </div>
      )}

      {tab === 'unicode' && (
        <div className="terminal-panel rounded-lg p-4 space-y-3 font-mono text-xs">
          <textarea rows={3} value={textInput} onChange={(e) => setTextInput(e.target.value)} className="terminal-input w-full p-2.5 rounded" />
          <div className="overflow-auto max-h-96 border border-[var(--border-subtle)] rounded">
            <table className="w-full text-left">
              <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-3 py-2">CHAR</th>
                  <th className="px-3 py-2">CODE_POINT</th>
                  <th className="px-3 py-2">JS_ESCAPE</th>
                  <th className="px-3 py-2">UTF-8_BYTES</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {unicodeRows.map((r, i) => (
                  <tr key={i}>
                    <td className="px-3 py-1.5 text-[var(--accent-emerald-bright)]">{r.char}</td>
                    <td className="px-3 py-1.5">{r.codePoint}</td>
                    <td className="px-3 py-1.5 text-[var(--accent-amber)]">{r.escape}</td>
                    <td className="px-3 py-1.5 text-[var(--text-secondary)]">{r.utf8}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'ids' && (
        <div className="space-y-4 font-mono text-xs">
          <div className="terminal-panel rounded-lg p-4 flex flex-wrap items-center gap-3">
            <select value={idType} onChange={(e) => setIdType(e.target.value as typeof idType)} className="terminal-input px-2.5 py-1.5 rounded">
              <option value="uuid-v4">UUID v4 (Random)</option>
              <option value="uuid-v7">UUID v7 (Time-ordered)</option>
              <option value="nanoid">NanoID (URL-Safe)</option>
            </select>
            <label>COUNT: <input type="number" min={1} max={500} value={idCount} onChange={(e) => setIdCount(Number(e.target.value))} className="terminal-input w-20 px-2 py-1 rounded" /></label>
            {idType === 'nanoid' && (
              <label>LEN: <input type="number" min={6} max={64} value={idLength} onChange={(e) => setIdLength(Number(e.target.value))} className="terminal-input w-16 px-2 py-1 rounded" /></label>
            )}
            <button type="button" onClick={generateIds} className="terminal-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>GENERATE</span>
            </button>
          </div>
          <CodeBlock title="GENERATED_IDENTIFIERS" value={generatedIds.join('\n')} filename="ids.txt" />
        </div>
      )}
    </div>
  );
}
