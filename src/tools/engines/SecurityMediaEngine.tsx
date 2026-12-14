import { useCallback, useEffect, useRef, useState } from 'react';
import { applyPalette, GIFEncoder, quantize } from 'gifenc';
import { KeyRound, Mic, Monitor, RefreshCw, Sparkles, Square, Video, Volume2 } from 'lucide-react';
import { CodeBlock } from '../../components/common/CodeBlock';
import { DropFileArea } from '../../components/common/DropFileArea';
import { downloadBlob, downloadText, formatBytes, stripExt } from '../../utils/download';

type SecMedTab = 'passwords' | 'totp' | 'keys' | 'audio' | 'synth' | 'recorders' | 'video';

function resolveSecMedTab(mode: string): SecMedTab {
  if (['password', 'passphrase', 'pin', 'rand-str', 'rand-hex', 'rand-b64', 'secret'].includes(mode)) return 'passwords';
  if (mode === 'totp') return 'totp';
  if (['keygen', 'rsa', 'ssh'].includes(mode)) return 'keys';
  if (['tone', 'noise', 'metronome', 'binaural', 'sweep', 'dtmf'].includes(mode)) return 'synth';
  if (['voice-rec', 'screen-rec', 'webcam-rec'].includes(mode)) return 'recorders';
  if (mode.startsWith('video-') || mode === 'extract-audio') return 'video';
  return 'audio';
}

const WORDLIST = [
  'amber', 'anchor', 'cipher', 'cobalt', 'cosmos', 'delta', 'emerald', 'falcon', 'forge', 'matrix',
  'nebula', 'obsidian', 'orbit', 'phoenix', 'prism', 'pulse', 'quantum', 'radar', 'signal', 'solar',
  'terminal', 'vector', 'velvet', 'vertex', 'vortex', 'zenith', 'arctic', 'beacon', 'chrome', 'drift',
];

function decodeBase32Bytes(secret: string): Uint8Array {
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let val = 0;
  const out: number[] = [];
  for (const ch of clean) {
    val = (val << 5) | alpha.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((val >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

function encodeAudioBufferToWav(buffer: AudioBuffer): Blob {
  const numCh = buffer.numberOfChannels;
  const length = buffer.length * numCh * 2 + 44;
  const out = new ArrayBuffer(length);
  const view = new DataView(out);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i += 1) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, length - 8, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * numCh * 2, true);
  view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, buffer.length * numCh * 2, true);

  let pos = 44;
  for (let i = 0; i < buffer.length; i += 1) {
    for (let ch = 0; ch < numCh; ch += 1) {
      const s = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      pos += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}

function arrayBufferToPem(buf: ArrayBuffer, label: string): string {
  const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
  const lines = b64.match(/.{1,64}/g)?.join('\n') ?? b64;
  return `-----BEGIN ${label}-----\n${lines}\n-----END ${label}-----`;
}

export function SecurityMediaEngine({ mode }: { mode: string }) {
  const [tab, setTab] = useState<SecMedTab>(() => resolveSecMedTab(mode));

  // Passwords
  const [pwMode, setPwMode] = useState<'password' | 'passphrase' | 'pin' | 'hex' | 'base64'>(
    mode === 'passphrase' ? 'passphrase' : mode === 'pin' ? 'pin' : mode === 'rand-hex' ? 'hex' : mode === 'rand-b64' ? 'base64' : 'password'
  );
  const [pwLen, setPwLen] = useState(20);
  const [pwSymbols, setPwSymbols] = useState(true);
  const [avoidAmbiguous, setAvoidAmbiguous] = useState(true);
  const [pwBatch, setPwBatch] = useState<string[]>([]);

  // TOTP
  const [totpSecret, setTotpSecret] = useState('JBSWY3DPEHPK3PXP');
  const [totpCode, setTotpCode] = useState('------');
  const [totpRemaining, setTotpRemaining] = useState(30);

  // Keys
  const [keyAlgo, setKeyAlgo] = useState<'RSA-2048' | 'ECDSA-P256'>(
    mode === 'rsa' ? 'RSA-2048' : 'ECDSA-P256'
  );
  const [pubPem, setPubPem] = useState('');
  const [privPem, setPrivPem] = useState('');

  // Audio DSP
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [audioGain, setAudioGain] = useState(1);
  const [audioSpeed, setAudioSpeed] = useState(1);
  const [audioReverse, setAudioReverse] = useState(mode === 'audio-rev');
  const [audioNorm, setAudioNorm] = useState(mode === 'audio-norm');
  const [audioMono, setAudioMono] = useState(mode === 'audio-mono');
  const [audioFade, setAudioFade] = useState(mode === 'audio-fade');
  const [trimStartPct, setTrimStartPct] = useState(0);
  const [trimEndPct, setTrimEndPct] = useState(100);
  const waveCanvasRef = useRef<HTMLCanvasElement>(null);

  // Synth / Metronome
  const [toneHz, setToneHz] = useState(440);
  const [tonePlaying, setTonePlaying] = useState(false);
  const [bpm, setBpm] = useState(120);
  const [metroOn, setMetroOn] = useState(false);
  const synthOscRef = useRef<OscillatorNode | null>(null);
  const synthCtxRef = useRef<AudioContext | null>(null);

  // Recorders
  const [recActive, setRecActive] = useState(false);
  const [recUrl, setRecUrl] = useState<string | null>(null);
  const [mediaStatus, setMediaStatus] = useState('');
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const videoExportBusyRef = useRef(false);

  useEffect(() => {
    return () => {
      try { synthOscRef.current?.stop(); } catch { /* ignore */ }
      void synthCtxRef.current?.close().catch(() => {});
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Video
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoMeta, setVideoMeta] = useState('');
  const [gifResultUrl, setGifResultUrl] = useState<string | null>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setTab(resolveSecMedTab(mode));
  }, [mode]);

  const generateSecrets = useCallback(() => {
    const out: string[] = [];
    for (let k = 0; k < 6; k += 1) {
      if (pwMode === 'passphrase') {
        const rnd = crypto.getRandomValues(new Uint32Array(Math.max(4, Math.min(8, Math.round(pwLen / 4)))));
        out.push(Array.from(rnd).map((v) => WORDLIST[v % WORDLIST.length]).join('-'));
      } else if (pwMode === 'pin') {
        const rnd = crypto.getRandomValues(new Uint8Array(Math.min(12, Math.max(4, pwLen))));
        out.push(Array.from(rnd).map((v) => String(v % 10)).join(''));
      } else if (pwMode === 'hex') {
        const rnd = crypto.getRandomValues(new Uint8Array(Math.ceil(pwLen / 2)));
        out.push(Array.from(rnd).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, pwLen));
      } else if (pwMode === 'base64') {
        const rnd = crypto.getRandomValues(new Uint8Array(pwLen));
        out.push(btoa(String.fromCharCode(...rnd)).slice(0, pwLen));
      } else {
        const rawChars =
          'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' +
          (pwSymbols ? '!@#$%^&*()-_=+[]{}' : '');
        const chars = avoidAmbiguous ? rawChars.replace(/[Il1O0]/g, '') : rawChars;
        const rnd = crypto.getRandomValues(new Uint32Array(pwLen));
        out.push(Array.from(rnd).map((v) => chars[v % chars.length]).join(''));
      }
    }
    setPwBatch(out);
  }, [pwMode, pwLen, pwSymbols, avoidAmbiguous]);

  useEffect(() => {
    generateSecrets();
  }, [generateSecrets]);

  // Live TOTP RFC 6238 timer
  useEffect(() => {
    if (tab !== 'totp') return;
    const update = async () => {
      const epoch = Math.floor(Date.now() / 1000);
      setTotpRemaining(30 - (epoch % 30));
      const counter = Math.floor(epoch / 30);
      const msg = new Uint8Array(8);
      const dv = new DataView(msg.buffer);
      dv.setBigUint64(0, BigInt(counter), false);
      const keyBytes = decodeBase32Bytes(totpSecret);
      if (keyBytes.length === 0) {
        setTotpCode('------');
        return;
      }
      const key = await crypto.subtle.importKey('raw', new Uint8Array(keyBytes).buffer, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
      const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
      const offset = hmac[hmac.length - 1] & 0x0f;
      const bin =
        ((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff);
      setTotpCode(String(bin % 1000000).padStart(6, '0'));
    };
    void update();
    const id = setInterval(() => void update(), 1000);
    return () => clearInterval(id);
  }, [tab, totpSecret]);

  const generateAsymmetricKeys = async () => {
    const algo =
      keyAlgo === 'RSA-2048'
        ? { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }
        : { name: 'ECDSA', namedCurve: 'P-256' };
    const kp = (await crypto.subtle.generateKey(algo, true, keyAlgo === 'RSA-2048' ? ['encrypt', 'decrypt'] : ['sign', 'verify'])) as CryptoKeyPair;
    const spki = await crypto.subtle.exportKey('spki', kp.publicKey);
    const pkcs8 = await crypto.subtle.exportKey('pkcs8', kp.privateKey);
    setPubPem(arrayBufferToPem(spki, 'PUBLIC KEY'));
    setPrivPem(arrayBufferToPem(pkcs8, 'PRIVATE KEY'));
  };

  // Draw waveform
  useEffect(() => {
    const c = waveCanvasRef.current;
    if (!c || !audioBuffer) return;
    const ctx = c.getContext('2d')!;
    c.width = 880;
    c.height = 160;
    ctx.fillStyle = '#06080c';
    ctx.fillRect(0, 0, c.width, c.height);
    const data = audioBuffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / c.width));
    ctx.strokeStyle = '#10b981';
    ctx.beginPath();
    for (let x = 0; x < c.width; x += 1) {
      let min = 1;
      let max = -1;
      for (let j = 0; j < step; j += 1) {
        const v = data[x * step + j] ?? 0;
        if (v < min) min = v;
        if (v > max) max = v;
      }
      ctx.moveTo(x, (1 + min) * 80);
      ctx.lineTo(x, (1 + max) * 80);
    }
    ctx.stroke();
  }, [audioBuffer, tab]);

  const loadDemoAudio = async () => {
    const sr = 44100;
    const ctx = new OfflineAudioContext(1, sr * 2, sr);
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(330, 0);
    osc.frequency.exponentialRampToValueAtTime(660, 1.8);
    osc.connect(ctx.destination);
    osc.start();
    const buf = await ctx.startRendering();
    setAudioBuffer(buf);
    setAudioFile(new File([], 'demo-sweep.wav'));
  };

  const exportProcessedWav = async () => {
    if (!audioBuffer) return;
    const safeStartPct = Math.min(trimStartPct, trimEndPct - 1);
    const startIdx = Math.max(0, Math.min(audioBuffer.length - 1, Math.floor((safeStartPct / 100) * audioBuffer.length)));
    const endIdx = Math.max(startIdx + 1, Math.min(audioBuffer.length, Math.floor((trimEndPct / 100) * audioBuffer.length)));
    const sliceLen = endIdx - startIdx;
    const outCh = audioMono ? 1 : audioBuffer.numberOfChannels;
    const targetLen = Math.max(1, Math.floor(sliceLen / audioSpeed));
    const offline = new OfflineAudioContext(outCh, targetLen, audioBuffer.sampleRate);
    const trimmed = offline.createBuffer(outCh, sliceLen, audioBuffer.sampleRate);

    let peak = 0.0001;
    if (audioMono && audioBuffer.numberOfChannels > 1) {
      const dst = trimmed.getChannelData(0);
      const chCount = audioBuffer.numberOfChannels;
      for (let i = 0; i < sliceLen; i += 1) {
        const sIdx = audioReverse ? endIdx - 1 - i : startIdx + i;
        let sum = 0;
        for (let c = 0; c < chCount; c += 1) {
          sum += audioBuffer.getChannelData(c)[sIdx] ?? 0;
        }
        dst[i] = sum / chCount;
        peak = Math.max(peak, Math.abs(dst[i]));
      }
    } else {
      for (let ch = 0; ch < outCh; ch += 1) {
        const dst = trimmed.getChannelData(ch);
        const src = audioBuffer.getChannelData(Math.min(ch, audioBuffer.numberOfChannels - 1));
        for (let i = 0; i < sliceLen; i += 1) {
          const sIdx = audioReverse ? endIdx - 1 - i : startIdx + i;
          dst[i] = src[sIdx] ?? 0;
          peak = Math.max(peak, Math.abs(dst[i]));
        }
      }
    }
    const mult = (audioNorm ? 0.98 / peak : 1) * audioGain;
    const fadeSamples = audioFade ? Math.min(Math.floor(audioBuffer.sampleRate * 0.5), Math.floor(sliceLen / 3)) : 0;
    for (let ch = 0; ch < outCh; ch += 1) {
      const dst = trimmed.getChannelData(ch);
      for (let i = 0; i < sliceLen; i += 1) {
        let env = 1;
        if (fadeSamples > 0 && i < fadeSamples) env = i / fadeSamples;
        else if (fadeSamples > 0 && i > sliceLen - fadeSamples) env = (sliceLen - i) / fadeSamples;
        dst[i] = Math.max(-1, Math.min(1, dst[i] * mult * env));
      }
    }

    const srcNode = offline.createBufferSource();
    srcNode.buffer = trimmed;
    srcNode.playbackRate.value = audioSpeed;
    srcNode.connect(offline.destination);
    srcNode.start();
    const rendered = await offline.startRendering();
    downloadBlob(encodeAudioBufferToWav(rendered), `${stripExt(audioFile?.name ?? 'audio')}-processed.wav`);
  };

  // Metronome loop
  useEffect(() => {
    if (!metroOn) return;
    const ctx = new AudioContext();
    const tick = () => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.value = 880;
      g.gain.setValueAtTime(0.3, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
      osc.connect(g).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.06);
    };
    tick();
    const id = setInterval(tick, Math.round(60000 / Math.max(30, bpm)));
    return () => {
      clearInterval(id);
      void ctx.close();
    };
  }, [metroOn, bpm]);

  const seekVideoSafely = async (v: HTMLVideoElement, timeSec: number) => {
    const safeT = Math.max(0, Number.isFinite(timeSec) ? timeSec : 0);
    if (Math.abs(v.currentTime - safeT) < 0.01) return;
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        v.removeEventListener('seeked', onSeek);
        resolve();
      }, 1500);
      const onSeek = () => {
        clearTimeout(timer);
        v.removeEventListener('seeked', onSeek);
        resolve();
      };
      v.addEventListener('seeked', onSeek, { once: true });
      v.currentTime = safeT;
    });
  };

  const startRecorder = async (kind: 'mic' | 'screen' | 'cam') => {
    try {
      setMediaStatus('');
      const stream =
        kind === 'screen'
          ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
          : kind === 'cam'
            ? await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
            : await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const chunks: Blob[] = [];
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        const actualMime = mr.mimeType || (kind === 'mic' ? 'audio/webm' : 'video/webm');
        const ext = actualMime.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(chunks, { type: actualMime });
        const url = URL.createObjectURL(blob);
        setRecUrl(url);
        downloadBlob(blob, `a2a-${kind}-recording.${ext}`);
        setRecActive(false);
      };
      mediaRecRef.current = mr;
      mr.start();
      setRecActive(true);
    } catch (err) {
      setMediaStatus(`Recording cancelled or unavailable: ${err instanceof Error ? err.message : 'Permission denied'}`);
    }
  };

  const convertVideoToGif = async () => {
    const v = videoElRef.current;
    if (!v || !v.videoWidth || videoExportBusyRef.current) return;
    if (!Number.isFinite(v.duration) || v.duration <= 0) {
      setMediaStatus('Cannot export GIF from a video with unknown duration (seek the video or use MP4/WebM with duration metadata).');
      return;
    }
    videoExportBusyRef.current = true;
    setMediaStatus('Encoding animated GIF (first 3 seconds, 12 frames)...');
    try {
      const w = Math.min(420, v.videoWidth);
      const h = Math.round((v.videoHeight / v.videoWidth) * w);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      const gif = GIFEncoder();
      const frames = 12;
      const step = Math.min(v.duration, 3) / frames;
      for (let i = 0; i < frames; i += 1) {
        await seekVideoSafely(v, i * step);
        ctx.drawImage(v, 0, 0, w, h);
        const rgba = ctx.getImageData(0, 0, w, h).data;
        const pal = quantize(rgba, 256);
        gif.writeFrame(applyPalette(rgba, pal), w, h, { palette: pal, delay: Math.round(step * 1000) });
      }
      gif.finish();
      const blob = new Blob([new Uint8Array(gif.bytes()).buffer], { type: 'image/gif' });
      setGifResultUrl(URL.createObjectURL(blob));
      downloadBlob(blob, `${stripExt(videoFile?.name ?? 'clip')}.gif`);
      setMediaStatus('GIF exported (first 3 seconds).');
    } catch (err) {
      setMediaStatus(`Error exporting GIF: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      videoExportBusyRef.current = false;
    }
  };

function formatCrackTime(entropyBits: number): string {
  // Assume 10^10 offline guesses/sec on a modern GPU cluster; divide by 2 for average case
  const log10Seconds = entropyBits * Math.LOG10E * Math.log(2) - Math.log10(2e10);
  if (log10Seconds < 0) return '< 1 second';
  const seconds = Math.pow(10, Math.min(log10Seconds, 18));
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))} seconds`;
  const minutes = seconds / 60;
  if (minutes < 60) return `${Math.round(minutes)} minutes`;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.round(hours)} hours`;
  const days = hours / 24;
  if (days < 365.25) return `${Math.round(days)} days`;
  const years = days / 365.25;
  if (years < 1e3) return `${Math.round(years)} years`;
  if (years < 1e6) return `${(years / 1e3).toFixed(1)} thousand years`;
  if (years < 1e9) return `${(years / 1e6).toFixed(1)} million years`;
  if (years < 1e12) return `${(years / 1e9).toFixed(1)} billion years`;
  return '> 1 trillion years';
}

function estimatePasswordStrength(
  pwMode: 'password' | 'passphrase' | 'pin' | 'hex' | 'base64',
  pwLen: number,
  pwSymbols: boolean,
  avoidAmbiguous: boolean
): { entropyBits: number; label: string; crackTime: string; detail: string } {
  let entropyBits: number;
  let detail: string;
  if (pwMode === 'passphrase') {
    const words = Math.max(4, Math.min(8, Math.round(pwLen / 4)));
    entropyBits = words * Math.log2(WORDLIST.length);
    detail = `${words} words from ${WORDLIST.length}-word list`;
  } else if (pwMode === 'pin') {
    const digits = Math.min(12, Math.max(4, pwLen));
    entropyBits = digits * Math.log2(10);
    detail = `${digits}-digit numeric PIN`;
  } else if (pwMode === 'hex') {
    entropyBits = pwLen * 4;
    detail = `${pwLen} hex chars (16-char pool)`;
  } else if (pwMode === 'base64') {
    entropyBits = pwLen * 6;
    detail = `${pwLen} Base64 chars (64-char pool)`;
  } else {
    const rawChars =
      'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' +
      (pwSymbols ? '!@#$%^&*()-_=+[]{}' : '');
    const chars = avoidAmbiguous ? rawChars.replace(/[Il1O0]/g, '') : rawChars;
    entropyBits = pwLen * Math.log2(chars.length);
    detail = `${pwLen} chars from ${chars.length}-char pool`;
  }
  const label =
    entropyBits < 40
      ? 'Weak'
      : entropyBits < 64
        ? 'Fair'
        : entropyBits < 90
          ? 'Strong'
          : 'Very strong';
  return {
    entropyBits,
    label,
    crackTime: formatCrackTime(entropyBits),
    detail,
  };
}

  const isSecurityMode = tab === 'passwords' || tab === 'totp' || tab === 'keys';
  const visibleTabs: Array<[SecMedTab, string]> = isSecurityMode
    ? [
        ['passwords', 'Passwords & Secrets'],
        ['totp', 'TOTP 2FA'],
        ['keys', 'RSA / ECDSA Keys'],
      ]
    : [
        ['audio', 'Audio DSP & WAV'],
        ['synth', 'Tone / Metronome'],
        ['recorders', 'Screen / Voice / Cam'],
        ['video', 'Video & GIF'],
      ];

  const pwStrength = estimatePasswordStrength(pwMode, pwLen, pwSymbols, avoidAmbiguous);

  return (
    <div className="space-y-4 font-mono text-xs">
      <div className="flex flex-wrap gap-1.5 p-2 terminal-panel rounded-lg text-[11px]">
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

      {tab === 'passwords' && (
        <div className="space-y-4">
          <div className="terminal-panel rounded-lg p-4 flex flex-wrap items-center gap-3">
            <select value={pwMode} onChange={(e) => setPwMode(e.target.value as typeof pwMode)} className="terminal-input px-2.5 py-1.5 rounded">
              <option value="password">Password</option>
              <option value="passphrase">Passphrase (Words)</option>
              <option value="pin">Numeric PIN</option>
              <option value="hex">Hex Secret</option>
              <option value="base64">Base64 Secret</option>
            </select>
            <label>LEN ({pwLen}): <input type="range" min={6} max={64} value={pwLen} onChange={(e) => setPwLen(Number(e.target.value))} /></label>
            <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={pwSymbols} onChange={(e) => setPwSymbols(e.target.checked)} /><span>Symbols</span></label>
            <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={avoidAmbiguous} onChange={(e) => setAvoidAmbiguous(e.target.checked)} /><span>No Il1O0</span></label>
            <button type="button" onClick={generateSecrets} className="terminal-btn-primary inline-flex items-center gap-1 px-3 py-1.5 rounded cursor-pointer"><RefreshCw className="w-3.5 h-3.5" /><span>Regenerate</span></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="terminal-panel rounded-lg p-3">
              <div className="text-[11px] text-[var(--text-muted)]">Strength</div>
              <div className={`text-sm font-bold ${
                pwStrength.entropyBits < 40
                  ? 'text-[var(--accent-danger)]'
                  : pwStrength.entropyBits < 64
                    ? 'text-[var(--accent-amber)]'
                    : 'text-[var(--accent-emerald)]'
              }`}>
                {pwStrength.label}
              </div>
              <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{pwStrength.detail}</div>
            </div>
            <div className="terminal-panel rounded-lg p-3">
              <div className="text-[11px] text-[var(--text-muted)]">Entropy</div>
              <div className="text-sm font-bold text-[var(--text-primary)]">{pwStrength.entropyBits.toFixed(1)} bits</div>
              <div className="text-[10px] text-[var(--text-muted)] mt-0.5">Via crypto.getRandomValues()</div>
            </div>
            <div className="terminal-panel rounded-lg p-3">
              <div className="text-[11px] text-[var(--text-muted)]">Est. crack time (10B/s offline)</div>
              <div className="text-sm font-bold text-[var(--text-primary)]">{pwStrength.crackTime}</div>
              <div className="text-[10px] text-[var(--text-muted)] mt-0.5">Average brute-force estimate</div>
            </div>
          </div>
          <CodeBlock title="Generated passwords" value={pwBatch.join('\n')} filename="secrets.txt" />
        </div>
      )}

      {tab === 'totp' && (
        <div className="terminal-panel rounded-lg p-5 space-y-4">
          <label className="block">Base32 secret: <input value={totpSecret} onChange={(e) => setTotpSecret(e.target.value)} className="terminal-input w-full px-3 py-2 rounded mt-1" /></label>
          <div className="terminal-elevated p-6 rounded flex items-center justify-between">
            <span className="text-3xl font-bold tracking-widest text-[var(--accent-emerald-bright)]">{totpCode}</span>
            <span className="text-sm text-[var(--accent-amber)]">Refreshes in {totpRemaining}s</span>
          </div>
        </div>
      )}

      {tab === 'keys' && (
        <div className="space-y-4">
          <div className="terminal-panel rounded-lg p-4 flex flex-wrap gap-3 items-center">
            <select value={keyAlgo} onChange={(e) => setKeyAlgo(e.target.value as typeof keyAlgo)} className="terminal-input px-2.5 py-1.5 rounded">
              <option value="ECDSA-P256">ECDSA P-256</option>
              <option value="RSA-2048">RSA 2048-bit</option>
            </select>
            <button type="button" onClick={() => void generateAsymmetricKeys()} className="terminal-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 rounded cursor-pointer"><KeyRound className="w-3.5 h-3.5" /><span>Generate keypair</span></button>
            {pubPem && <button type="button" onClick={() => downloadText(pubPem, 'id_a2a.pub')} className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer">Save public key</button>}
            {privPem && <button type="button" onClick={() => downloadText(privPem, 'id_a2a.pem')} className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer">Save private key</button>}
          </div>
          {pubPem && <div className="grid grid-cols-1 md:grid-cols-2 gap-4"><CodeBlock title="Public key (SPKI)" value={pubPem} filename="public.pem" /><CodeBlock title="Private key (PKCS8)" value={privPem} filename="private.pem" /></div>}
        </div>
      )}

      {tab === 'audio' && (
        <div className="space-y-4">
          <DropFileArea
            accept="audio/*"
            label="Drop MP3, WAV, OGG, FLAC, or M4A audio"
            onFiles={async (fs) => {
              const ctx = new AudioContext();
              try {
                const decoded = await ctx.decodeAudioData(await fs[0].arrayBuffer());
                setAudioFile(fs[0]);
                setAudioBuffer(decoded);
                setMediaStatus('');
              } catch {
                setMediaStatus('Could not decode that audio file (unsupported or corrupted format).');
              } finally {
                await ctx.close().catch(() => {});
              }
            }}
          >
            <button type="button" onClick={() => void loadDemoAudio()} className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer"><Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" /><span>Try sample audio</span></button>
          </DropFileArea>

          {audioBuffer && (
            <div className="terminal-panel rounded-lg p-4 space-y-4">
              <div className="flex flex-wrap justify-between text-[var(--text-secondary)]">
                <span>DURATION: {audioBuffer.duration.toFixed(2)}s · {audioBuffer.sampleRate} Hz · {audioBuffer.numberOfChannels}ch</span>
                <button type="button" onClick={() => void exportProcessedWav()} className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer">Download WAV</button>
              </div>
              <canvas ref={waveCanvasRef} className="w-full rounded border border-[var(--border-subtle)]" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label>GAIN ({audioGain.toFixed(1)}×): <input type="range" min={0.2} max={3} step={0.1} value={audioGain} onChange={(e) => setAudioGain(Number(e.target.value))} className="w-full" /></label>
                <label>SPEED ({audioSpeed.toFixed(2)}×): <input type="range" min={0.5} max={2} step={0.05} value={audioSpeed} onChange={(e) => setAudioSpeed(Number(e.target.value))} className="w-full" /></label>
                <label>TRIM START ({trimStartPct}%): <input type="range" min={0} max={90} value={trimStartPct} onChange={(e) => setTrimStartPct(Number(e.target.value))} className="w-full" /></label>
                <label>TRIM END ({trimEndPct}%): <input type="range" min={10} max={100} value={trimEndPct} onChange={(e) => setTrimEndPct(Number(e.target.value))} className="w-full" /></label>
              </div>
              <div className="flex flex-wrap gap-3">
                <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={audioNorm} onChange={(e) => setAudioNorm(e.target.checked)} /><span>Normalize Peak</span></label>
                <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={audioReverse} onChange={(e) => setAudioReverse(e.target.checked)} /><span>Reverse</span></label>
                <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={audioMono} onChange={(e) => setAudioMono(e.target.checked)} /><span>Stereo → Mono</span></label>
                <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={audioFade} onChange={(e) => setAudioFade(e.target.checked)} /><span>0.5s Fade In/Out</span></label>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'synth' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="text-[var(--accent-emerald)]">Tone generator ({toneHz} Hz)</div>
            <input type="range" min={40} max={2000} value={toneHz} onChange={(e) => { setToneHz(Number(e.target.value)); if (synthOscRef.current) synthOscRef.current.frequency.value = Number(e.target.value); }} className="w-full" />
            <button
              type="button"
              onClick={() => {
                if (tonePlaying) {
                  try { synthOscRef.current?.stop(); } catch { /* ignore */ }
                  synthOscRef.current = null;
                  void synthCtxRef.current?.close().catch(() => {});
                  synthCtxRef.current = null;
                  setTonePlaying(false);
                } else {
                  const ctx = new AudioContext();
                  const osc = ctx.createOscillator();
                  osc.frequency.value = toneHz;
                  osc.connect(ctx.destination);
                  osc.start();
                  synthCtxRef.current = ctx;
                  synthOscRef.current = osc;
                  setTonePlaying(true);
                }
              }}
              className="terminal-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 rounded cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{tonePlaying ? 'STOP_TONE' : 'PLAY_TONE'}</span>
            </button>
          </div>
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="text-[var(--accent-emerald)]">METRONOME ({bpm} BPM) &amp; NOISE / DTMF</div>
            <input type="range" min={40} max={220} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-full" />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setMetroOn((m) => !m)} className="terminal-btn-secondary px-4 py-1.5 rounded cursor-pointer">
                {metroOn ? 'STOP_METRONOME' : 'START_METRONOME'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const ctx = new AudioContext();
                  const len = ctx.sampleRate * 1.5;
                  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
                  const d = buf.getChannelData(0);
                  for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * 0.2;
                  const src = ctx.createBufferSource();
                  src.buffer = buf;
                  src.connect(ctx.destination);
                  src.start();
                  setTimeout(() => { void ctx.close().catch(() => {}); }, 1700);
                }}
                className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer"
              >
                PLAY_1.5S_WHITE_NOISE
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5 pt-2">
              {([
                ['1', 697, 1209], ['2', 697, 1336], ['3', 697, 1477], ['A', 697, 1633],
                ['4', 770, 1209], ['5', 770, 1336], ['6', 770, 1477], ['B', 770, 1633],
                ['7', 852, 1209], ['8', 852, 1336], ['9', 852, 1477], ['C', 852, 1633],
                ['*', 941, 1209], ['0', 941, 1336], ['#', 941, 1477], ['D', 941, 1633],
              ] as Array<[string, number, number]>).map(([lbl, f1, f2]) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => {
                    const ctx = new AudioContext();
                    const o1 = ctx.createOscillator();
                    const o2 = ctx.createOscillator();
                    const g = ctx.createGain();
                    g.gain.value = 0.12;
                    o1.frequency.value = f1;
                    o2.frequency.value = f2;
                    o1.connect(g).connect(ctx.destination);
                    o2.connect(g);
                    o1.start();
                    o2.start();
                    o1.stop(ctx.currentTime + 0.18);
                    o2.stop(ctx.currentTime + 0.18);
                    setTimeout(() => { void ctx.close().catch(() => {}); }, 300);
                  }}
                  className="terminal-btn-secondary py-1.5 rounded cursor-pointer"
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'recorders' && (
        <div className="terminal-panel rounded-lg p-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={recActive} onClick={() => void startRecorder('screen')} className="terminal-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer"><Monitor className="w-3.5 h-3.5" /><span>Record screen</span></button>
            <button type="button" disabled={recActive} onClick={() => void startRecorder('mic')} className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer"><Mic className="w-3.5 h-3.5" /><span>Record mic</span></button>
            <button type="button" disabled={recActive} onClick={() => void startRecorder('cam')} className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer"><Video className="w-3.5 h-3.5" /><span>Record webcam</span></button>
            {recActive && <button type="button" onClick={() => mediaRecRef.current?.stop()} className="terminal-btn-amber inline-flex items-center gap-1.5 px-3 py-1.5 rounded cursor-pointer"><Square className="w-3.5 h-3.5" /><span>Stop &amp; save</span></button>}
          </div>
          {mediaStatus && <div className="p-2 rounded border border-[var(--accent-amber)] bg-[var(--accent-amber-dim)] text-[var(--accent-amber)]">{mediaStatus}</div>}
          {recUrl && <video src={recUrl} controls className="w-full max-h-72 rounded bg-black" />}
        </div>
      )}

      {tab === 'video' && (
        <div className="space-y-4">
          <DropFileArea
            accept="video/*"
            label="Drop MP4, WebM, or MOV video for local inspection, frame capture & GIF export"
            onFiles={(fs) => {
              setVideoFile(fs[0]);
              setVideoUrl(URL.createObjectURL(fs[0]));
            }}
          />
          {videoUrl && (
            <div className="terminal-panel rounded-lg p-4 space-y-3">
              <video
                ref={videoElRef}
                src={videoUrl}
                controls
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  setVideoMeta(`${videoFile?.name} (${formatBytes(videoFile?.size ?? 0)}) · ${v.videoWidth}×${v.videoHeight} · ${v.duration.toFixed(2)}s`);
                }}
                className="w-full max-h-80 rounded bg-black"
              />
              {videoMeta && <div className="text-[var(--accent-emerald)]">{videoMeta}</div>}
              {mediaStatus && <div className="p-2 rounded border border-[var(--accent-amber)] bg-[var(--accent-amber-dim)] text-[var(--accent-amber)]">{mediaStatus}</div>}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const v = videoElRef.current;
                    if (!v || !v.videoWidth) return;
                    const c = document.createElement('canvas');
                    c.width = v.videoWidth;
                    c.height = v.videoHeight;
                    c.getContext('2d')!.drawImage(v, 0, 0);
                    c.toBlob((b) => b && downloadBlob(b, 'video-frame.png'), 'image/png');
                  }}
                  className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer"
                >
                  Capture current frame (PNG)
                </button>
                <button type="button" onClick={() => void convertVideoToGif()} className="terminal-btn-primary px-3 py-1.5 rounded cursor-pointer">
                  Export clip as GIF
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const v = videoElRef.current;
                    if (!v || !v.videoWidth || videoExportBusyRef.current) return;
                    if (!Number.isFinite(v.duration) || v.duration <= 0) {
                      setMediaStatus('Storyboard requires a video with a finite duration.');
                      return;
                    }
                    videoExportBusyRef.current = true;
                    try {
                      const thumbs = 6;
                      const cellW = 240;
                      const cellH = Math.round((v.videoHeight / v.videoWidth) * cellW);
                      const c = document.createElement('canvas');
                      c.width = cellW * 3;
                      c.height = cellH * 2;
                      const ctx = c.getContext('2d')!;
                      for (let i = 0; i < thumbs; i += 1) {
                        await seekVideoSafely(v, ((i + 0.5) / thumbs) * v.duration);
                        ctx.drawImage(v, (i % 3) * cellW, Math.floor(i / 3) * cellH, cellW, cellH);
                      }
                      c.toBlob((b) => b && downloadBlob(b, 'video-storyboard.png'), 'image/png');
                    } finally {
                      videoExportBusyRef.current = false;
                    }
                  }}
                  className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer"
                >
                  Export storyboard (PNG)
                </button>
              </div>
              {gifResultUrl && <img src={gifResultUrl} alt="Exported GIF" className="max-h-60 rounded border border-[var(--border-subtle)]" />}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
