import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export { pdfjsLib };

export function sanitizeForPdfFont(text: string, font: PDFFont): { safe: string; replaced: number } {
  let replaced = 0;
  let safe = '';
  for (const ch of text) {
    if (ch === '\n' || ch === '\r' || ch === '\t') {
      safe += ch === '\t' ? '  ' : ch;
      continue;
    }
    try {
      font.encodeText(ch);
      safe += ch;
    } catch {
      safe += '?';
      replaced += 1;
    }
  }
  return { safe, replaced };
}

export async function loadPdfJsDoc(bytes: Uint8Array | ArrayBuffer) {
  const data = new Uint8Array(bytes);
  const task = pdfjsLib.getDocument({ data });
  return task.promise;
}

export async function withPdfJsDoc<T>(
  bytes: Uint8Array | ArrayBuffer,
  fn: (doc: pdfjsLib.PDFDocumentProxy) => Promise<T>
): Promise<T> {
  const data = new Uint8Array(bytes);
  const task = pdfjsLib.getDocument({ data });
  try {
    const doc = await task.promise;
    return await fn(doc);
  } finally {
    await task.destroy().catch(() => {});
  }
}

export async function renderPdfPageToCanvas(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  scale = 1.4
): Promise<void> {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  await page.render({ canvas, viewport }).promise;
}

export function parsePageRangeExpression(expr: string, totalPages: number): number[] {
  const result: number[] = [];
  const parts = expr
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of parts) {
    if (part.includes('-')) {
      const [aStr, bStr] = part.split('-').map((s) => s.trim());
      const a = Math.max(1, parseInt(aStr, 10));
      const b = Math.min(totalPages, parseInt(bStr, 10));
      if (!Number.isNaN(a) && !Number.isNaN(b) && a <= b) {
        for (let i = a; i <= b; i += 1) result.push(i);
      }
    } else {
      const n = parseInt(part, 10);
      if (!Number.isNaN(n) && n >= 1 && n <= totalPages) result.push(n);
    }
  }
  return result;
}

export async function createSamplePdfBytes(
  titlePrefix = 'Sample Document',
  pageCount = 3
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${titlePrefix} — anything2anything`);
  doc.setAuthor('anything2anything Local PDF Engine');
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const mono = await doc.embedFont(StandardFonts.Courier);

  for (let i = 1; i <= pageCount; i += 1) {
    const page = doc.addPage([595.28, 841.89]); // A4
    page.drawRectangle({
      x: 36,
      y: 740,
      width: 523,
      height: 64,
      color: rgb(0.04, 0.07, 0.1),
      borderColor: rgb(0.06, 0.72, 0.5),
      borderWidth: 1.5,
    });
    page.drawText(`${titlePrefix.toUpperCase()} // PAGE ${i} OF ${pageCount}`, {
      x: 52,
      y: 774,
      size: 16,
      font: bold,
      color: rgb(0.2, 0.85, 0.6),
    });
    page.drawText('Generated 100% locally in browser RAM via pdf-lib', {
      x: 52,
      y: 752,
      size: 10,
      font: mono,
      color: rgb(0.75, 0.82, 0.88),
    });

    const lines = [
      `Section ${i}.1 — Local Processing Telemetry`,
      'Zero file bytes were transmitted to any remote server.',
      `Document reference code: A2A-PDF-${1000 + i * 111}`,
      'Client coordinates, tables, and vector layers remain lossless.',
      `Sample metric row: Page=${i}, Format=A4 (595x842 pt), Status=VALID`,
    ];
    lines.forEach((line, idx) => {
      page.drawText(line, {
        x: 44,
        y: 690 - idx * 28,
        size: 12,
        font: mono,
        color: rgb(0.12, 0.16, 0.22),
      });
    });
  }

  return doc.save();
}

export async function encryptAesGcmBytes(plainBytes: Uint8Array, password: string): Promise<Uint8Array> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new Uint8Array(plainBytes).buffer)
  );
  const magic = new TextEncoder().encode('A2AENC01');
  const out = new Uint8Array(magic.length + salt.length + iv.length + cipher.length);
  out.set(magic, 0);
  out.set(salt, magic.length);
  out.set(iv, magic.length + salt.length);
  out.set(cipher, magic.length + salt.length + iv.length);
  return out;
}

export async function decryptAesGcmBytes(encryptedBytes: Uint8Array, password: string): Promise<Uint8Array> {
  // Header (8) + salt (16) + iv (12) + GCM auth tag (16) = 52 bytes minimum
  if (encryptedBytes.length < 52) {
    throw new Error('Invalid or truncated .a2aenc container (file is too short).');
  }
  const magic = new TextDecoder().decode(encryptedBytes.slice(0, 8));
  if (magic !== 'A2AENC01') {
    throw new Error('Invalid .a2aenc container magic header.');
  }
  const salt = encryptedBytes.slice(8, 24);
  const iv = encryptedBytes.slice(24, 36);
  const cipher = encryptedBytes.slice(36);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
    return new Uint8Array(plain);
  } catch {
    throw new Error('Decryption failed — wrong passphrase or corrupted file.');
  }
}
