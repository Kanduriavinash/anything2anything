# anything2anything (`A2A`)

> **550+ Browser-Local Utilities across 12 Categories — Zero Bytes Uploaded.**

**anything2anything** is a client-side multi-tool workbench built with React, TypeScript, Vite, and Tailwind CSS in a Cyber Terminal aesthetic. Every file conversion, PDF edit, CAD inspection, audio DSP transform, QR/barcode generation, cryptographic check, and invoice PDF export runs strictly inside your active browser tab using Web APIs (`Canvas`, `Web Crypto`, `Web Audio`, `MediaRecorder`, `IndexedDB`) and bundled JS/WASM libraries (`pdf-lib`, `pdfjs-dist`, `jszip`, `qrcode`, `jsqr`, `jsbarcode`, `js-yaml`, `marked`, `dompurify`, `gifenc`, `omggif`).

## Key Features
- **Zero-Upload Local Execution**: Sensitive contracts, photos, keys, and CSVs stay in browser RAM.
- **Universal Drop Zone**: Drop files or press `Ctrl+V` on `/` to detect formats via magic bytes, stage temporarily in IndexedDB, and launch matching tools with the file pre-loaded.
- **`Ctrl+K` Command Palette**: Fuzzy launch bar across all 550 tools, 12 category codes, and file extensions.
- **12 Categories**:
  - `[IMG]` **Images** — Compress, resize, convert (WebP/PNG/JPEG), batch ZIP, photo editor, convolution filters, redaction, background cutout, mockups, GIF maker/extractor, ICO/favicons, EXIF strip, webcam
  - `[PDF]` **PDF** — Merge, split, organize, watermark, page numbers, Bates numbering, signatures, irreversible raster redaction, N-Up, booklet, compress, inspect, extract text/images/HTML/Markdown/CSV
  - `[DAT]` **Data** — JSON Studio (Raw, Tree, Table, YAML, CSV, TypeScript, SQL, JSONPath, Schema, Diff), CSV Studio (editable grid, profiler, SVG Bar/Line/Pie charts), Statistics & Mock Data
  - `[DEV]` **Developer** — JWT decode/sign, MD5/SHA/HMAC hashes, Base64/Base32/Hex/URL/Morse/Unicode encoders, Regex Lab, Diff Checker, HTTP Client, cURL/Fetch, IPv4/IPv6 CIDR subnetting, SQL/YAML/XML/CSS formatters, live sandboxed HTML/CSS/JS playground
  - `[TXT]` **Text** — GFM Markdown editor & sanitized preview, 6-metric telemetry, case/line transforms, extractors, PII redactor, Unicode text styles
  - `[DSN]` **Design** — Color studio & WCAG contrast, gradients/shadows/glass/neumorphism/brutalism/blobs, fluid `clamp()`, type scales, local font inspector, SVG optimizer
  - `[FIL]` **Files & CAD** — ZIP create/extract/browse, magic-byte file inspector, Shannon entropy, hex viewer, duplicate finder, batch rename, PBKDF2 + AES-256-GCM encryption, 2D ASCII AutoCAD `.dxf` viewer & DXF-to-PDF
  - `[UTL]` **Utilities** — QR generator (8 payloads) & scanner, barcodes, scientific calculator, unit/base/Roman/word converters, loan/EMI/mortgage/BMI, world clock/Pomodoro/stopwatch, dice & pickers
  - `[BIZ]` **Business** — Watermark-free PDF invoices/quotes/POs/packing slips, profit margin/ROAS/CTR/CPC calculators
  - `[SOC]` **Social** — Social image/OG/thumbnail maker (13+ presets), character counter, thread splitter
  - `[SEC]` **Security** — CSPRNG passwords/passphrases, live RFC 6238 TOTP 2FA, RSA/ECDSA key pairs
  - `[MED]` **Media** — Audio DSP waveform trimmer & `.wav` exporter, tone/noise/metronome/DTMF synth, screen/voice/webcam WebM recorders, video frame capture & video-to-GIF

## Local Development

```bash
npm install
npm run dev      # Start local dev workbench
npm run build    # Typecheck & bundle production dist/
npm run lint     # Run oxlint checks
```
