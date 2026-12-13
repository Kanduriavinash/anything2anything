import type { HandoffFileRecord } from '../types/tool';

const DB_NAME = 'a2a_handoff_db';
const STORE_NAME = 'staged_files';
const ACTIVE_KEY = 'active_handoff';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB unavailable'));
  });
}

function bytesMatch(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((b, idx) => bytes[offset + idx] === b);
}

export async function inspectAndDetectFile(file: File): Promise<HandoffFileRecord> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const mime = file.type.toLowerCase();

  let detectedKind: HandoffFileRecord['detectedKind'] = 'binary';
  let detectedLabel = 'Binary / Generic File';
  let textPreview: string | undefined;

  // Magic-byte signatures first (true format detection regardless of filename extension)
  if (bytesMatch(bytes, [0x25, 0x50, 0x44, 0x46])) {
    detectedKind = 'pdf';
    detectedLabel = 'PDF Document (%PDF)';
  } else if (bytesMatch(bytes, [0x89, 0x50, 0x4e, 0x47])) {
    detectedKind = 'image';
    detectedLabel = 'PNG Image';
  } else if (bytesMatch(bytes, [0xff, 0xd8, 0xff])) {
    detectedKind = 'image';
    detectedLabel = 'JPEG Image';
  } else if (bytesMatch(bytes, [0x47, 0x49, 0x46, 0x38])) {
    detectedKind = 'image';
    detectedLabel = 'GIF Image';
  } else if (
    bytesMatch(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytesMatch(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    detectedKind = 'image';
    detectedLabel = 'WebP Image';
  } else if (bytesMatch(bytes, [0x42, 0x4d])) {
    detectedKind = 'image';
    detectedLabel = 'BMP Bitmap Image';
  } else if (bytesMatch(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    detectedKind = 'zip';
    detectedLabel = ext === 'docx' || ext === 'xlsx' || ext === 'pptx'
      ? `Office / ZIP Archive (.${ext})`
      : 'ZIP Archive (PK)';
  } else if (
    bytesMatch(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytesMatch(bytes, [0x57, 0x41, 0x56, 0x45], 8)
  ) {
    detectedKind = 'audio';
    detectedLabel = 'WAV PCM Audio';
  } else if (
    bytesMatch(bytes, [0x49, 0x44, 0x33]) ||
    bytesMatch(bytes, [0xff, 0xfb]) ||
    bytesMatch(bytes, [0x4f, 0x67, 0x67, 0x53]) ||
    bytesMatch(bytes, [0x66, 0x4c, 0x61, 0x43]) ||
    mime.startsWith('audio/')
  ) {
    detectedKind = 'audio';
    detectedLabel = `Audio Stream (${ext.toUpperCase() || mime || 'AUDIO'})`;
  } else if (
    bytesMatch(bytes, [0x1a, 0x45, 0xdf, 0xa3]) ||
    bytesMatch(bytes, [0x66, 0x74, 0x79, 0x70], 4) ||
    mime.startsWith('video/')
  ) {
    detectedKind = 'video';
    detectedLabel = `Video Container (${ext.toUpperCase() || mime || 'VIDEO'})`;
  } else if (mime.startsWith('image/')) {
    detectedKind = 'image';
    detectedLabel = `Image (${ext.toUpperCase() || mime})`;
  } else {
    // Text heuristics on first 8KB
    const sample = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 8192));
    const trimmed = sample.trimStart();
    const looksText = !sample.includes('\u0000');

    if (ext === 'dxf' || (trimmed.startsWith('0\nSECTION') || trimmed.startsWith('0\r\nSECTION'))) {
      detectedKind = 'dxf';
      detectedLabel = 'AutoCAD ASCII DXF Drawing';
      textPreview = sample.slice(0, 600);
    } else if (ext === 'svg' || trimmed.startsWith('<svg') || (trimmed.startsWith('<?xml') && sample.includes('<svg'))) {
      detectedKind = 'svg';
      detectedLabel = 'SVG Vector Graphic';
      textPreview = sample.slice(0, 600);
    } else if (
      ext === 'json' ||
      ext === 'jsonl' ||
      (looksText && (trimmed.startsWith('{') || trimmed.startsWith('[')))
    ) {
      detectedKind = 'json';
      detectedLabel = ext === 'jsonl' ? 'JSON Lines (.jsonl)' : 'JSON Data';
      textPreview = sample.slice(0, 600);
    } else if (ext === 'csv' || ext === 'tsv') {
      detectedKind = 'csv';
      detectedLabel = ext === 'tsv' ? 'TSV Tabular Data' : 'CSV Tabular Data';
      textPreview = sample.slice(0, 600);
    } else if (ext === 'yaml' || ext === 'yml') {
      detectedKind = 'yaml';
      detectedLabel = 'YAML Configuration';
      textPreview = sample.slice(0, 600);
    } else if (ext === 'md' || ext === 'markdown') {
      detectedKind = 'markdown';
      detectedLabel = 'Markdown Document';
      textPreview = sample.slice(0, 600);
    } else if (looksText || mime.startsWith('text/')) {
      detectedKind = 'text';
      detectedLabel = ext ? `Text / Code (.${ext})` : 'Plain Text';
      textPreview = sample.slice(0, 600);
    }
  }

  return {
    id: crypto.randomUUID(),
    name: file.name,
    size: file.size,
    mimeType: file.type || 'application/octet-stream',
    detectedKind,
    detectedLabel,
    createdAt: Date.now(),
    buffer,
    textPreview,
  };
}

export async function stageHandoffFile(record: HandoffFileRecord): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record, ACTIVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful fallback if IndexedDB disabled
  }
}

export async function consumeHandoffFile(): Promise<HandoffFileRecord | null> {
  try {
    const db = await openDb();
    const record = await new Promise<HandoffFileRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(ACTIVE_KEY);
      getReq.onsuccess = () => {
        const val = (getReq.result as HandoffFileRecord | undefined) ?? null;
        if (val) store.delete(ACTIVE_KEY);
        resolve(val);
      };
      getReq.onerror = () => reject(getReq.error);
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function peekHandoffFile(): Promise<HandoffFileRecord | null> {
  try {
    const db = await openDb();
    const record = await new Promise<HandoffFileRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(ACTIVE_KEY);
      req.onsuccess = () => resolve((req.result as HandoffFileRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function clearHandoffStorage(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export function handoffRecordToFile(record: HandoffFileRecord): File {
  return new File([record.buffer], record.name, { type: record.mimeType });
}

export function getRecommendedSlugsForKind(kind: HandoffFileRecord['detectedKind']): string[] {
  switch (kind) {
    case 'image':
      return [
        'image-compress',
        'edit-image-text',
        'photo-editor',
        'remove-background',
        'image-resize',
        'image-convert',
        'images-to-pdf',
        'favicon-generator',
        'color-extractor',
        'image-metadata',
        'social-image-maker',
        'image-to-base64',
        'file-inspector',
      ];
    case 'pdf':
      return [
        'pdf-studio',
        'pdf-merge',
        'pdf-compress',
        'pdf-split',
        'pdf-to-images',
        'pdf-to-text',
        'pdf-redact',
        'pdf-watermark',
        'pdf-inspector',
        'extract-pdf-images',
      ];
    case 'csv':
      return [
        'csv-studio',
        'csv-to-json',
        'csv-chart',
        'csv-analyzer',
        'csv-cleaner',
        'csv-to-sql',
      ];
    case 'json':
      return [
        'json-studio',
        'json-formatter',
        'json-validator',
        'json-to-csv',
        'json-to-typescript',
        'yaml-to-json',
        'json-to-sql',
      ];
    case 'yaml':
      return ['yaml-to-json', 'yaml-formatter', 'json-studio'];
    case 'zip':
      return ['zip-extract', 'zip-file-browser', 'file-inspector', 'file-hash'];
    case 'dxf':
      return ['dxf-viewer', 'dxf-to-pdf', 'file-inspector'];
    case 'svg':
      return ['svg-tools', 'svg-optimizer', 'svg-to-png', 'svg-inspector', 'favicon-generator'];
    case 'audio':
      return [
        'audio-trimmer',
        'audio-waveform',
        'audio-spectrogram',
        'normalize-audio',
        'audio-speed',
        'audio-inspector',
      ];
    case 'video':
      return [
        'video-inspector',
        'video-to-gif',
        'video-frames',
        'video-trim',
        'video-resize',
        'mute-video',
      ];
    case 'markdown':
      return ['markdown-editor', 'markdown-to-html', 'markdown-to-pdf', 'word-counter'];
    case 'text':
      return [
        'text-cleaner',
        'word-counter',
        'diff-checker',
        'markdown-editor',
        'encrypt-text',
        'hash-generator',
        'file-inspector',
      ];
    default:
      return ['file-inspector', 'hex-viewer', 'file-hash', 'zip-create', 'encrypt-file'];
  }
}
