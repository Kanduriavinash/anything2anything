# anything2anything (`A2A`)

> **551 Free, Private Browser-Local Tools across 12 Categories — Light Mode Default with Dark Mode Toggle.**

[![Live App](https://img.shields.io/badge/LIVE_WORKBENCH-anything2anything-10b981?style=for-the-badge)](https://anything2anything-eight.vercel.app/) [![Tools](https://img.shields.io/badge/LOCAL_TOOLS-551%2B-0b1017?style=for-the-badge)](#category-explorer) [![Categories](https://img.shields.io/badge/CATEGORIES-12-f59e0b?style=for-the-badge)](#category-explorer) [![Privacy](https://img.shields.io/badge/SERVER_UPLOADS-0_BYTES-10b981?style=for-the-badge)](#privacy-architecture)

**Live Website:** **[https://anything2anything-eight.vercel.app/](https://anything2anything-eight.vercel.app/)**

**anything2anything** executes every image edit, PDF transformation, CAD inspection, JSON/CSV conversion, audio DSP filter, cryptographic operation, and invoice PDF export **strictly inside your browser tab**. Nothing is uploaded to any server, no accounts or paywalls exist, and exported files carry zero watermarks.

---

## Core Platform Features (Click to Expand)

<details>
<summary><strong>Universal Drop Zone &amp; Magic-Byte Router</strong> — Drop any file or press Ctrl+V on the home page</summary>

On the [Home Workbench](https://anything2anything-eight.vercel.app/), dropping a file or pasting with `Ctrl+V` / `Cmd+V` inspects file magic header bytes locally, stages the buffer temporarily in `IndexedDB` (`a2a_handoff_db`), and presents instant one-click routes into compatible tools with your file already loaded:

| Detected Input | Auto-Routed Workbenches |
| :--- | :--- |
| **Images** (`PNG`, `JPEG`, `WebP`, `GIF`, `BMP`, `AVIF`) | Image Compress, **Edit Text in Image**, Photo Editor, Remove Background, Image Resize/Convert, Images to PDF, Favicon Generator, Color Extractor, Image Metadata, Social Image Maker, Base64 |
| **PDF** (`%PDF`) | PDF Studio, PDF Merge, PDF Compress, PDF Split, PDF to Images, PDF to Text, PDF Redact, PDF Watermark, PDF Inspector, Extract PDF Images |
| **CAD / Vector** (`.dxf`, `.svg`) | DXF Viewer, DXF to PDF, SVG Tools, SVG Optimizer, SVG to PNG, File Inspector |
| **Structured Data** (`.json`, `.jsonl`, `.csv`, `.tsv`, `.yaml`) | JSON Studio, JSON Formatter, JSON to CSV/TypeScript/SQL, CSV Studio, CSV Chart, CSV Cleaner, YAML to JSON |
| **Archives & Binary** (`.zip`, `.docx`, any binary) | ZIP Archive Extractor, ZIP File Browser, File Inspector, Hex Viewer, File Hash, Encrypt File |
| **Media & Text** (`.mp3`, `.wav`, `.mp4`, `.webm`, `.md`, `.txt`) | Audio Trimmer, Audio Waveform, Video Inspector, Video to GIF, Markdown Editor, Word Counter, Text Diff, Encrypt Text |

</details>

<details>
<summary><strong>Command Launcher (<code>Ctrl+K</code> / <code>/</code>), Favorites, History &amp; Local Storage</strong></summary>

- **Instant Command Palette**: Press `Ctrl+K` (Mac: `Cmd+K`) or `/` anywhere to fuzzy-search all **551 tools**, category codes (`[IMG]`, `[PDF]`, `[DEV]`), and file formats (`webp`, `dxf`, `jwt`, `totp`, `wav`) with `↑`/`↓`/`Enter` navigation.
- **Themes & Density**: Opens in **Light** mode by default with a top-bar **Dark / Light** toggle (plus **System** mode) and **Compact** / **Comfortable** spacing on [Settings](https://anything2anything-eight.vercel.app/settings).
- **Favorites & Recent History**: Pin frequently used tools with `★` ([Favorites](https://anything2anything-eight.vercel.app/favorites)), review recent tools ([Recent](https://anything2anything-eight.vercel.app/recent)), or inspect exact `localStorage` bytes and wipe all local data anytime from Settings.

</details>

<details id="privacy-architecture">
<summary><strong>Zero-Upload Privacy Architecture &amp; Transparent Browser Boundaries</strong></summary>

1. **100% Client-Side Execution**: Powered by Web APIs (`HTML5 Canvas`, `Web Crypto`, `Web Audio`, `MediaRecorder`, `IndexedDB`, `FileReader`) and bundled JS/WASM engines (`pdf-lib`, `pdfjs-dist`, `jszip`, `tesseract.js`, `qrcode`, `jsqr`, `jsbarcode`, `js-yaml`, `marked`, `dompurify`, `gifenc`, `omggif`).
2. **Network Transparency**: Only the explicit [HTTP Client](https://anything2anything-eight.vercel.app/tools/http-client) sends user-triggered requests (`fetch()`), and [Edit Text in Image](https://anything2anything-eight.vercel.app/tools/edit-image-text) loads the `tesseract.js` English OCR model in-browser when scanning image text (manual drag editing works completely offline).
3. **Honest Client-Side Boundaries**:
   - Pure-JS `pdf-lib` cannot natively write or crack standard PDF AES/RC4 password encryption streams — `PDF Protect` / `PDF Unlock` explain this openly and offer PBKDF2 + AES-256-GCM encrypted `.a2aenc` file containers instead.
   - Full Office pagination (`.docx` / `.pptx`) requires native desktop suites; dropping `.docx`/`.pptx` in PDF Studio extracts document XML text locally into a clean PDF.
   - Hardware capture (`Webcam`, `Voice`, `Screen Recorder`) requires user browser permission prompts.

</details>

---

<a id="category-explorer"></a>
## Category Explorer (12 Categories · 551 Unique Tools)

Click any **Category** in the index table below to jump straight to its expandable options list, or click **Open Live** to browse that category directly on the live site.

| Code | Category (Jump to Options) | Tools | Overview | Live Category Page |
| :--- | :--- | :---: | :--- | :--- |
| `[IMG]` | [**Images**](#cat-images) | **100** | Compress, resize, convert, edit, remove backgrounds, crop, mockups, GIFs, icons & EXIF. | [Open /images →](https://anything2anything-eight.vercel.app/images) |
| `[PDF]` | [**PDF**](#cat-pdf) | **64** | Merge, split, compress, annotate, watermark, Bates, redact, inspect & convert locally. | [Open /pdf →](https://anything2anything-eight.vercel.app/pdf) |
| `[DAT]` | [**Data**](#cat-data) | **38** | JSON Studio, CSV Studio, YAML, SQL converters, schema validators, charts & mock datasets. | [Open /data →](https://anything2anything-eight.vercel.app/data) |
| `[DEV]` | [**Developer**](#cat-developer) | **134** | JWT, Regex, Diff, HTTP client, cURL, formatters, playgrounds, subnets, Git & encoders. | [Open /developer →](https://anything2anything-eight.vercel.app/developer) |
| `[TXT]` | [**Text**](#cat-text) | **68** | Markdown editor, word counters, case converters, extractors, redactors & Unicode styles. | [Open /text →](https://anything2anything-eight.vercel.app/text) |
| `[DSN]` | [**Design**](#cat-design) | **45** | Color palettes, WCAG contrast, gradients, CSS shadows, glassmorphism, SVG & type scales. | [Open /design →](https://anything2anything-eight.vercel.app/design) |
| `[FIL]` | [**Files & CAD**](#cat-files) | **19** | ZIP create/extract, magic-byte file inspector, hex viewer, file encryption & DXF CAD viewer. | [Open /files →](https://anything2anything-eight.vercel.app/files) |
| `[UTL]` | [**Utilities**](#cat-utilities) | **91** | QR & barcode studio, scientific calculator, unit/finance/date converters, timers & dice. | [Open /utilities →](https://anything2anything-eight.vercel.app/utilities) |
| `[BIZ]` | [**Business**](#cat-business) | **32** | Invoices, receipts, quotes, purchase orders, profit margins, ROI, ROAS & tax calculators. | [Open /business →](https://anything2anything-eight.vercel.app/business) |
| `[SOC]` | [**Social**](#cat-social) | **32** | OG cards, YouTube thumbnails, IG/X/LinkedIn resizers, thread splitters & caption tools. | [Open /social →](https://anything2anything-eight.vercel.app/social) |
| `[SEC]` | [**Security**](#cat-security) | **36** | Crypto passwords, passphrases, TOTP 2FA, SSH/RSA keypairs, AES encryption & redaction. | [Open /security →](https://anything2anything-eight.vercel.app/security) |
| `[MED]` | [**Media**](#cat-media) | **40** | Screen/mic/webcam recorders, audio DSP & WAV export, waveform, spectrogram & video to GIF. | [Open /media →](https://anything2anything-eight.vercel.app/media) |

> **Tip:** Click any category bar below to expand its subcategories, then click any subcategory to explore every individual tool, all included options, and direct launch links.

<a id="cat-images"></a>
<details>
<summary><strong>[IMG] Images — 100 Tools</strong> · Compress, resize, convert, edit, remove backgrounds, crop, mockups, GIFs, icons & EXIF.</summary>

> **Explore Live Category:** **[https://anything2anything-eight.vercel.app/images](https://anything2anything-eight.vercel.app/images)**

<details>
<summary><strong>All Included Images Controls, Options &amp; Export Formats</strong></summary>

- **Edit Text in Image**: Drop any screenshot/invoice -> auto dual-pass OCR detects text -> click directly on text to edit inline, drag to move with cursor, switch 13 fonts & weights, or drag custom regions.
- **Batch Compress & Convert**: Drop multiple PNG/JPEG/AVIF files -> choose WebP/JPEG/PNG, quality, max width, aspect crop, rotate/flip, rounded/circle mask -> download all in one `.zip`.
- **Photo Editor & Cutouts**: Adjust brightness/contrast/hue/blur/vignette/grain, apply 3×3 convolution/duotone/halftone/pixel-art filters, draw redaction/pixelate boxes, or remove white/green-screen backgrounds.
- **Engine `image-batch`**: Format (`WebP`, `JPEG`, `PNG`), Quality (`10%–100%`), Max Width/Height resize, Rotate (`0/90/180/270°`), Flip H/V, Aspect Crop (`1:1`, `16:9`, `4:3`, `3:2`, `9:16`), Border width/color, Corner Radius, Circle Mask, EXIF strip, Single or Batch `.zip` download.
- **Engine `photo-editor`**: Brightness, Contrast, Saturation, Hue, Blur, Gamma, Sepia, Grayscale, Vignette, Film Grain, Presets (`Vivid`, `B&W`, `Warm`, `Fade`), Convolution/Pixel Filters (`Invert`, `Duotone`, `Posterize`, `Threshold`, `Solarize`, `Emboss`, `Sharpen`, `Edge`, `Sketch`, `Halftone`, `Pixel Art`, `Color Blindness`), Meme/Caption/Tiled Watermark overlays, Click-drag Solid Redact & Pixelate Mosaic.
- **Engine `image-suite`**: Device/Browser/OS Mockups, Vertical/Horizontal Stitch & Contact Sheet, Grid Tile Slicer (`.zip`), Before/After Split Compare Slider, Animated GIF Maker (`gifenc`) & GIF Frame Extractor (`omggif`), Multi-res `.ico` + Favicon/App Icon `.zip`, Sprite Sheet + JSON Atlas, Placeholder/Background/Mesh/Dots/Noise PNGs, Base64 Data URI, ASCII Art, Color Quantizer, JPEG/PNG Metadata Viewer & Stripper, SVG→PNG, Webcam Photo.
- **Engine `image-cutout`**: Smart Connected Flood-Fill (click background pixel), White/Light BG Knockout, Green/Blue/Custom Chroma Key, Signature Ink Extractor, Color Tolerance & Edge Feather sliders, Transparent PNG export.
- **Engine `image-text-edit`**: Auto Dual-Pass OCR (dark/light & colored text), Click-on-image inline text typing, Cursor drag repositioning (`POS(x,y)` + Arrow keys), Left/Right erase resize handles, 13 Font Families (`Auto UI Sans`, `Inter`, `Roboto`, `Space Grotesk`, `JetBrains Mono`, `Segoe UI`, `Arial`, `Consolas`, `Georgia`, etc.), Weights `300–800`, Size (`8–300px`), Letter Tracking, `Solid Fill` / `Row Gradient Inpaint` / `Soft Blur` erase, PNG/JPEG/WebP export.

</details>

<details>
<summary><strong>Compress & Optimize (4 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Image Compress** | Compress PNG, JPEG & WebP images locally with live byte-savings readout and EXIF stripping. | [Open →](https://anything2anything-eight.vercel.app/tools/image-compress) |
| **Batch Images** | Process dozens of images simultaneously with shared resize, format, and quality presets and ZIP export. | [Open →](https://anything2anything-eight.vercel.app/tools/batch-images) |
| **Image Optimizer** | Optimize web assets for smallest payload using WebP or tuned JPEG encoding. | [Open →](https://anything2anything-eight.vercel.app/tools/image-optimizer) |
| **Batch Compress** | Bulk compress product shots and screenshots with zero 20-file limits. | [Open →](https://anything2anything-eight.vercel.app/tools/batch-compress) |

</details>

<details>
<summary><strong>Resize & Crop (12 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Image Resize** | Resize images by exact dimensions, max width/height, or aspect ratio without quality loss. | [Open →](https://anything2anything-eight.vercel.app/tools/image-resize) |
| **Image Crop** | Crop images to 1:1, 16:9, 4:3, 3:2, 9:16 or custom aspect ratios. | [Open →](https://anything2anything-eight.vercel.app/tools/image-crop) |
| **Image Rotate** | Rotate images 90°, 180°, or 270° locally with instant export. | [Open →](https://anything2anything-eight.vercel.app/tools/image-rotate) |
| **Batch Resize** | Resize multiple images in one pass and export all outputs in a ZIP archive. | [Open →](https://anything2anything-eight.vercel.app/tools/batch-resize) |
| **Image Split** | Slice an image into an M×N grid of tiles and download them as a ZIP. | [Open →](https://anything2anything-eight.vercel.app/tools/image-split) |
| **Image Transform** | Rotate, flip, crop, and resize images in a unified transform pass. | [Open →](https://anything2anything-eight.vercel.app/tools/image-transform) |
| **Image Flip** | Mirror images horizontally or vertically with zero server round-trips. | [Open →](https://anything2anything-eight.vercel.app/tools/image-flip) |
| **Batch Rotate** | Rotate an entire folder of photos 90°, 180°, or 270° in one click. | [Open →](https://anything2anything-eight.vercel.app/tools/batch-rotate) |
| **Batch Crop** | Center-crop batches of images to uniform aspect ratios. | [Open →](https://anything2anything-eight.vercel.app/tools/batch-crop) |
| **Image Border** | Add customizable solid padding borders around images. | [Open →](https://anything2anything-eight.vercel.app/tools/image-border) |
| **Rounded Corners** | Clip crisp transparent rounded corners onto PNG and WebP images. | [Open →](https://anything2anything-eight.vercel.app/tools/rounded-corners) |
| **Circle Crop** | Crop portraits and avatars into clean transparent PNG circles. | [Open →](https://anything2anything-eight.vercel.app/tools/circle-crop) |

</details>

<details>
<summary><strong>Format Conversion (13 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Image Convert** | Convert between WebP, PNG, JPEG, AVIF, BMP, and GIF strictly inside your browser. | [Open →](https://anything2anything-eight.vercel.app/tools/image-convert) |
| **Batch Convert** | Bulk convert PNG, JPG, WebP, BMP, and AVIF images locally. | [Open →](https://anything2anything-eight.vercel.app/tools/batch-convert) |
| **JPG To PNG** | Convert JPEG photos to lossless PNG files locally. | [Open →](https://anything2anything-eight.vercel.app/tools/jpg-to-png) |
| **PNG To JPG** | Convert heavy PNG screenshots to compact JPEG files. | [Open →](https://anything2anything-eight.vercel.app/tools/png-to-jpg) |
| **JPG To WebP** | Convert JPEGs to modern WebP for faster websites. | [Open →](https://anything2anything-eight.vercel.app/tools/jpg-to-webp) |
| **PNG To WebP** | Convert PNGs (including alpha transparency) to smaller WebP files. | [Open →](https://anything2anything-eight.vercel.app/tools/png-to-webp) |
| **WebP To JPG** | Convert WebP images into universal JPEG format. | [Open →](https://anything2anything-eight.vercel.app/tools/webp-to-jpg) |
| **WebP To PNG** | Convert WebP graphics into lossless PNG images. | [Open →](https://anything2anything-eight.vercel.app/tools/webp-to-png) |
| **AVIF To JPG** | Decode browser-supported AVIF images and export as JPEG. | [Open →](https://anything2anything-eight.vercel.app/tools/avif-to-jpg) |
| **AVIF To PNG** | Convert AVIF images into lossless PNG format. | [Open →](https://anything2anything-eight.vercel.app/tools/avif-to-png) |
| **BMP To PNG** | Convert uncompressed BMP bitmaps into compact PNG files. | [Open →](https://anything2anything-eight.vercel.app/tools/bmp-to-png) |
| **GIF To PNG** | Convert static GIFs into crisp PNG images. | [Open →](https://anything2anything-eight.vercel.app/tools/gif-to-png) |
| **SVG To PNG** | Rasterize SVG vector graphics to crisp 1×–4× PNG exports. | [Open →](https://anything2anything-eight.vercel.app/tools/svg-to-png) |

</details>

<details>
<summary><strong>Photo Editing & Filters (30 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Photo Editor** | Adjust brightness, contrast, saturation, blur, rotation, crop, and presets in real time. | [Open →](https://anything2anything-eight.vercel.app/tools/photo-editor) |
| **Image Redact** | Draw irreversible solid redaction boxes over sensitive names, faces, or secrets. | [Open →](https://anything2anything-eight.vercel.app/tools/image-redact) |
| **Image Pixelate** | Pixelate selected rectangular regions or whole images locally. | [Open →](https://anything2anything-eight.vercel.app/tools/image-pixelate) |
| **Image Watermark** | Stamp single or tiled translucent text watermarks onto photos. | [Open →](https://anything2anything-eight.vercel.app/tools/image-watermark) |
| **Image Filters** | Apply studio color grading and convolution filters in real time. | [Open →](https://anything2anything-eight.vercel.app/tools/image-filters) |
| **Image Effects** | Apply artistic duotone, sketch, halftone, emboss, and pixel art effects. | [Open →](https://anything2anything-eight.vercel.app/tools/image-effects) |
| **Grayscale Image** | Convert color images to clean monochrome grayscale. | [Open →](https://anything2anything-eight.vercel.app/tools/grayscale-image) |
| **Sepia Filter** | Give photos a warm archival sepia tone. | [Open →](https://anything2anything-eight.vercel.app/tools/sepia-filter) |
| **Invert Image** | Invert RGB channels to produce a negative image. | [Open →](https://anything2anything-eight.vercel.app/tools/invert-image) |
| **Duotone Generator** | Map image shadows and highlights to custom dual-tone colors. | [Open →](https://anything2anything-eight.vercel.app/tools/duotone-generator) |
| **Posterize Image** | Reduce tonal levels for crisp screen-print poster effects. | [Open →](https://anything2anything-eight.vercel.app/tools/posterize-image) |
| **Threshold Image** | Convert images to pure 1-bit black & white using adjustable luminance threshold. | [Open →](https://anything2anything-eight.vercel.app/tools/threshold-image) |
| **Emboss Image** | Apply a 3×3 directional convolution kernel for 3D bas-relief embossing. | [Open →](https://anything2anything-eight.vercel.app/tools/emboss-image) |
| **Edge Detection** | Run Sobel edge-detection filtering directly on pixel luminance. | [Open →](https://anything2anything-eight.vercel.app/tools/edge-detection) |
| **Photo To Sketch** | Turn photographs into pencil-style line sketches locally. | [Open →](https://anything2anything-eight.vercel.app/tools/photo-to-sketch) |
| **Halftone Generator** | Render classic print-style halftone dot grids from any image. | [Open →](https://anything2anything-eight.vercel.app/tools/halftone-generator) |
| **Pixel Art Maker** | Downsample and quantize photos into retro pixel art sprites. | [Open →](https://anything2anything-eight.vercel.app/tools/pixel-art-maker) |
| **Colorize Image** | Apply custom color tint overlays and hue washes to images. | [Open →](https://anything2anything-eight.vercel.app/tools/colorize-image) |
| **Vignette Effect** | Darken corners subtly to draw focus toward the center. | [Open →](https://anything2anything-eight.vercel.app/tools/vignette-effect) |
| **Film Grain** | Blend organic analog film grain noise over photos. | [Open →](https://anything2anything-eight.vercel.app/tools/film-grain) |
| **Blur Image** | Apply smooth Gaussian-style blur to backgrounds or images. | [Open →](https://anything2anything-eight.vercel.app/tools/blur-image) |
| **Sharpen Image** | Enhance crispness using a 3×3 unsharp convolution kernel. | [Open →](https://anything2anything-eight.vercel.app/tools/sharpen-image) |
| **Gamma Correction** | Adjust non-linear gamma exposure curves on canvas pixels. | [Open →](https://anything2anything-eight.vercel.app/tools/gamma-correction) |
| **Hue Shift** | Rotate color hue angles cleanly across 360 degrees. | [Open →](https://anything2anything-eight.vercel.app/tools/hue-shift) |
| **Solarize Image** | Partially invert highlights above a luminance threshold for Sabattier solarization. | [Open →](https://anything2anything-eight.vercel.app/tools/solarize-image) |
| **Image Color Blindness** | Preview how images appear under Protanopia, Deuteranopia, and Tritanopia. | [Open →](https://anything2anything-eight.vercel.app/tools/image-color-blindness) |
| **Meme Generator** | Add classic Impact-style top and bottom meme captions locally. | [Open →](https://anything2anything-eight.vercel.app/tools/meme-generator) |
| **Add Caption** | Place clean styled caption bars or overlays onto images. | [Open →](https://anything2anything-eight.vercel.app/tools/add-caption) |
| **Add Text To Image** | Overlay custom fonts, strokes, and positioned labels onto photos. | [Open →](https://anything2anything-eight.vercel.app/tools/add-text-to-image) |
| **Edit Text in Image** | Detect or select existing text inside any image, erase it cleanly via perimeter inpainting, and replace it locally. | [Open →](https://anything2anything-eight.vercel.app/tools/edit-image-text) |

</details>

<details>
<summary><strong>Background & Cutout (4 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Remove Background** | Isolate subjects locally with flood-fill edge removal and color tolerance. | [Open →](https://anything2anything-eight.vercel.app/tools/remove-background) |
| **Remove White Background** | Knock out white or light backgrounds into clean alpha transparency. | [Open →](https://anything2anything-eight.vercel.app/tools/remove-white-background) |
| **Signature Extractor** | Extract crisp handwritten signatures from paper photos onto transparent PNGs. | [Open →](https://anything2anything-eight.vercel.app/tools/signature-extractor) |
| **Green Screen Remover** | Chroma-key green or blue backgrounds with spill suppression. | [Open →](https://anything2anything-eight.vercel.app/tools/green-screen-remover) |

</details>

<details>
<summary><strong>Mockups, Frames & Icons (22 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Screenshot Studio** | Frame screenshots inside clean browser, macOS, Windows, phone, and laptop mockups with custom gradients. | [Open →](https://anything2anything-eight.vercel.app/tools/screenshot-studio) |
| **Image Combine** | Combine multiple images side-by-side or vertically into one composite canvas. | [Open →](https://anything2anything-eight.vercel.app/tools/image-combine) |
| **Contact Sheet** | Generate multi-column thumbnail contact sheets with filenames from image batches. | [Open →](https://anything2anything-eight.vercel.app/tools/contact-sheet) |
| **Screenshot Stitch Vertical** | Stitch scrolling screenshots vertically into one continuous tall image. | [Open →](https://anything2anything-eight.vercel.app/tools/screenshot-stitch-vertical) |
| **Screenshot Stitch Horizontal** | Align and stitch multiple screenshots horizontally side by side. | [Open →](https://anything2anything-eight.vercel.app/tools/screenshot-stitch-horizontal) |
| **Browser Mockup** | Wrap screenshots in a sleek browser address bar frame. | [Open →](https://anything2anything-eight.vercel.app/tools/browser-mockup) |
| **macOS Window Frame** | Frame UI screenshots inside a dark/light macOS window shell. | [Open →](https://anything2anything-eight.vercel.app/tools/macos-window-frame) |
| **Windows Window Frame** | Place captures inside a crisp Windows desktop titlebar frame. | [Open →](https://anything2anything-eight.vercel.app/tools/windows-window-frame) |
| **Phone Mockup** | Preview mobile screenshots inside a realistic smartphone bezel. | [Open →](https://anything2anything-eight.vercel.app/tools/phone-mockup) |
| **Laptop Mockup** | Display web app captures inside a minimalist laptop screen frame. | [Open →](https://anything2anything-eight.vercel.app/tools/laptop-mockup) |
| **GIF Maker** | Encode multiple images into an animated GIF with custom FPS and loop settings. | [Open →](https://anything2anything-eight.vercel.app/tools/gif-maker) |
| **Favicon Generator** | Build 16px–512px PNGs, multi-res .ico, and webmanifest ZIP from one logo. | [Open →](https://anything2anything-eight.vercel.app/tools/favicon-generator) |
| **Text Favicon** | Design crisp letter, monogram, or emoji favicons and export as PNG & ICO. | [Open →](https://anything2anything-eight.vercel.app/tools/text-favicon) |
| **Image To ICO** | Package PNG/JPG images into valid multi-resolution Windows .ico files. | [Open →](https://anything2anything-eight.vercel.app/tools/image-to-ico) |
| **App Icon Generator** | Generate iOS, Android, PWA, and desktop icon size bundles in a ZIP. | [Open →](https://anything2anything-eight.vercel.app/tools/app-icon-generator) |
| **Sprite Sheet Generator** | Pack multiple frames into a game-ready sprite sheet PNG plus JSON atlas. | [Open →](https://anything2anything-eight.vercel.app/tools/sprite-sheet-generator) |
| **Background Generator** | Generate procedural cyber grids, gradients, and dot textures. | [Open →](https://anything2anything-eight.vercel.app/tools/background-generator) |
| **Mesh Gradient Generator** | Create multi-point fluid mesh gradients and export PNG or CSS. | [Open →](https://anything2anything-eight.vercel.app/tools/mesh-gradient-generator) |
| **Pattern Generator** | Design repeatable geometric SVG/PNG tile patterns. | [Open →](https://anything2anything-eight.vercel.app/tools/pattern-generator) |
| **Noise Texture Generator** | Create subtle monochrome or color film-noise PNG textures. | [Open →](https://anything2anything-eight.vercel.app/tools/noise-texture-generator) |
| **CSS Pattern Generator** | Generate pure CSS repeating-gradient background patterns. | [Open →](https://anything2anything-eight.vercel.app/tools/css-pattern-generator) |
| **GIF Frames** | Decode animated GIFs frame-by-frame and download individual PNGs or ZIP. | [Open →](https://anything2anything-eight.vercel.app/tools/gif-frames) |

</details>

<details>
<summary><strong>Metadata & Utilities (11 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Image Metadata** | Inspect binary EXIF camera data, dimensions, color depth, and embedded tags. | [Open →](https://anything2anything-eight.vercel.app/tools/image-metadata) |
| **Remove Metadata** | Strip EXIF, camera serials, and GPS location tags cleanly from photos. | [Open →](https://anything2anything-eight.vercel.app/tools/remove-metadata) |
| **Color Extractor** | Extract dominant color palettes from any image using pixel quantization. | [Open →](https://anything2anything-eight.vercel.app/tools/color-extractor) |
| **Image Palette** | Sample top brand swatches from photos and export HEX, RGB, and CSS variables. | [Open →](https://anything2anything-eight.vercel.app/tools/image-palette) |
| **Image Dimensions** | Inspect exact pixel width, height, megapixel count, aspect ratio, and file size. | [Open →](https://anything2anything-eight.vercel.app/tools/image-dimensions) |
| **Image Compare** | Interactive split-slider before/after visual diff between two images. | [Open →](https://anything2anything-eight.vercel.app/tools/image-compare) |
| **Image Viewer** | Inspect high-resolution images with zoom, dimensions, and instant format conversion. | [Open →](https://anything2anything-eight.vercel.app/tools/image-viewer) |
| **Image To ASCII** | Convert any photo into monospace ASCII art with adjustable character ramps. | [Open →](https://anything2anything-eight.vercel.app/tools/image-to-ascii) |
| **Placeholder Image** | Generate custom W×H PNG or SVG placeholder images with labels. | [Open →](https://anything2anything-eight.vercel.app/tools/placeholder-image) |
| **Image To Base64** | Encode images into Base64 strings, Data URIs, and CSS background snippets. | [Open →](https://anything2anything-eight.vercel.app/tools/image-to-base64) |
| **Webcam Photo** | Take mirror-toggled snapshots from your camera with filters and download locally. | [Open →](https://anything2anything-eight.vercel.app/tools/webcam-photo) |

</details>

<details>
<summary><strong>Convert To & From PDF (3 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Images to PDF Converter** *(also in pdf)* | Combine JPG, PNG, and WebP images into a clean A4 or fit-to-image PDF. | [Open →](https://anything2anything-eight.vercel.app/tools/images-to-pdf) |
| **PDF to Images Converter** *(also in pdf)* | Render every PDF page into crisp PNG, JPEG, or WebP images locally. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-to-images) |
| **Extract PDF Images** *(also in pdf)* | Extract embedded raster images directly from PDF operator streams as PNGs. | [Open →](https://anything2anything-eight.vercel.app/tools/extract-pdf-images) |

</details>

<details>
<summary><strong>Color & Accessibility (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Color Blindness Simulator** *(also in design)* | Simulate Protanopia, Deuteranopia, Tritanopia, and Achromatopsia on UI palettes. | [Open →](https://anything2anything-eight.vercel.app/tools/color-blindness-simulator) |

</details>

</details>

<a id="cat-pdf"></a>
<details>
<summary><strong>[PDF] PDF — 64 Tools</strong> · Merge, split, compress, annotate, watermark, Bates, redact, inspect & convert locally.</summary>

> **Explore Live Category:** **[https://anything2anything-eight.vercel.app/pdf](https://anything2anything-eight.vercel.app/pdf)**

<details>
<summary><strong>All Included PDF Controls, Options &amp; Export Formats</strong></summary>

- **PDF Merge & Organize**: Drop multiple PDFs -> view thumbnails, drag/arrow reorder, rotate, duplicate, reverse, extract page ranges, odd/even split, or interleave duplex scans.
- **PDF Studio**: Apply watermarks, page numbers, headers/footers, legal Bates numbers, signature boxes, irreversible raster redaction, N-Up (`2-up`/`4-up`), booklet imposition, blank-page cleanup, lossless/raster compression, and full text/image/HTML/Markdown/CSV extraction.
- **Engine `pdf-organize`**: Multi-PDF lossless `pdf-lib` merge, visual page thumbnails (`pdfjs-dist`), drag/arrow page reorder, rotate individual/all pages, duplicate, delete, reverse order, range extraction (`1-3, 7`), odd/even split, duplex scan interleave, split-all-pages `.zip`.
- **Engine `pdf-studio`**: Diagonal Watermark, Page Numbers (`Page X of Y`), Header/Footer, Date Stamp, Legal Bates Numbering, Signature Stamp, Irreversible Visual Raster Redact, Flatten PDF, 2-Up / 4-Up N-Up, Booklet Imposition, Crop/Resize/Margins, Auto Blank-Page Removal, Lossless Metadata-Strip & Raster Compression, Side-by-Side PDF Compare, Fullscreen Presentation, Structure/Fonts/Dimensions Inspector, Extract Text/Markdown/HTML/CSV/Embedded Images, Images/Text/MD/HTML/DOCX→PDF, plus PBKDF2+AES-256-GCM `.a2aenc` container fallback.

</details>

<details>
<summary><strong>Organize & Merge (12 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **PDF Merge** | Merge multiple unencrypted PDFs losslessly with drag/step reordering and custom filename. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-merge) |
| **PDF Split** | Split PDFs by page ranges, fixed chunks, or single pages into a ZIP download. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-split) |
| **PDF Extract** | Extract specific page numbers or ranges (e.g. 1-3, 7) into a new PDF. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-extract) |
| **PDF Delete Pages** | Remove unwanted pages from a PDF visually before saving. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-delete-pages) |
| **PDF Reorder** | Rearrange PDF page sequence with visual thumbnails. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-reorder) |
| **PDF Rotate** | Rotate individual or all PDF pages 90°, 180°, or 270° losslessly. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-rotate) |
| **PDF Duplicate** | Duplicate selected pages inside a PDF document. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-duplicate) |
| **PDF Reverse** | Reverse the page order of a scanned PDF in one click. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-reverse) |
| **PDF Organizer** | Visual multi-file PDF page organizer to mix, rotate, delete, and reorder pages. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-organizer) |
| **PDF Delete Blank** | Automatically detect and remove blank scanner pages via pixel luminance variance. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-delete-blank) |
| **PDF Extract Odd Even** | Split or extract only odd-numbered or even-numbered pages. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-extract-odd-even) |
| **PDF Interleave** | Interleave odd-front and even-back scan PDFs in alternating or reverse-even order. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-interleave) |

</details>

<details>
<summary><strong>Annotate, Sign & Watermark (9 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **PDF Editor** | Complete local PDF studio for annotating, stamping, organizing, and converting PDFs. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-editor) |
| **PDF Studio** | All-in-one 19+ operation client-side PDF workbench. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-studio) |
| **PDF Annotate** | Stamp text notes, watermarks, dates, and signatures across PDF pages. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-annotate) |
| **PDF Sign** | Draw or type your signature and stamp it onto chosen PDF pages. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-sign) |
| **PDF Watermark** | Add diagonal or centered translucent text watermarks across PDF pages. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-watermark) |
| **PDF Page Numbers** | Insert customizable "Page X of Y" footers or headers on every page. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-page-numbers) |
| **PDF Header Footer** | Add custom top headers and bottom footers across all pages. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-header-footer) |
| **PDF Add Date** | Stamp today’s or a custom date onto PDF pages. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-add-date) |
| **PDF Bates Numbering** | Apply sequential legal Bates numbers (e.g. EXH-0001) across documents. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-bates-numbering) |

</details>

<details>
<summary><strong>Redact, Flatten & Layout (7 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **PDF Redact** | Draw solid black redaction boxes and burn them into irreversible raster PDF pages. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-redact) |
| **PDF Flatten** | Flatten form fields and annotations or rasterize pages into static images. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-flatten) |
| **PDF N-Up Layout** | Tile 2, 4, or 6 PDF pages onto each output sheet for compact handouts. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-n-up-layout) |
| **PDF Booklet** | Impose PDF pages into saddle-stitch 2-up booklet spreads. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-booklet) |
| **PDF Crop** | Trim PDF page crop boxes by custom top/right/bottom/left point margins. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-crop) |
| **PDF Resize** | Scale PDF pages cleanly to A4, Letter, Legal, or custom dimensions. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-resize) |
| **PDF Margins** | Expand outer white margins around existing PDF page content. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-margins) |

</details>

<details>
<summary><strong>Inspect & Compress (15 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **PDF Compress** | Shrink PDF file size via object re-save, metadata stripping, or tunable raster DPI compression. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-compress) |
| **PDF Viewer** | Fast local PDF reader with page thumbnails, zoom, and metadata readout. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-viewer) |
| **PDF Inspector** | Inspect PDF metadata, page dimensions, fonts, PDF version, and object stats. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-inspector) |
| **PDF Remove Metadata** | Scrub Author, Creator, Producer, and XMP fields from PDF documents. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-remove-metadata) |
| **PDF Size Analyzer** | Analyze page dimensions, embedded image counts, and document byte weight. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-size-analyzer) |
| **PDF Compare** | Compare two PDFs side by side with visual page diff and text diff. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-compare) |
| **PDF Structure** | Inspect PDF catalog, page count, media boxes, and object metadata. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-structure) |
| **PDF Page Counter** | Count total pages across one or multiple dropped PDF files instantly. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-page-counter) |
| **PDF Page Dimensions** | Inspect exact width/height in points, inches, and millimeters for every page. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-page-dimensions) |
| **PDF Version** | Detect the PDF specification header version (1.4, 1.7, etc.) locally. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-version) |
| **PDF Fonts** | List font families referenced across PDF pages via pdfjs-dist. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-fonts) |
| **PDF Attachments** | Inspect PDF catalog attachments and embedded file streams. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-attachments) |
| **PDF Color Space** | Inspect page color spaces and raster rendering specs. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-color-space) |
| **PDF Word Counter** | Count words, characters, lines, and estimated reading time inside PDFs. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-word-counter) |
| **PDF Presentation** | Present PDF pages as fullscreen keyboard-driven slides. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-presentation) |

</details>

<details>
<summary><strong>Convert To & From PDF (14 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Images to PDF Converter** | Combine JPG, PNG, and WebP images into a clean A4 or fit-to-image PDF. | [Open →](https://anything2anything-eight.vercel.app/tools/images-to-pdf) |
| **PDF to Images Converter** | Render every PDF page into crisp PNG, JPEG, or WebP images locally. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-to-images) |
| **PDF To Text** | Extract clean plain text from multi-page PDFs with zero uploads. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-to-text) |
| **Extract PDF Images** | Extract embedded raster images directly from PDF operator streams as PNGs. | [Open →](https://anything2anything-eight.vercel.app/tools/extract-pdf-images) |
| **PDF Screenshot** | Render crisp high-DPI PNG screenshots of individual PDF pages. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-screenshot) |
| **Text To PDF** | Generate clean multi-page wrapped PDF documents from plain text. | [Open →](https://anything2anything-eight.vercel.app/tools/text-to-pdf) |
| **Markdown To PDF** | Format Markdown headings, lists, and code blocks into a clean downloadable PDF. | [Open →](https://anything2anything-eight.vercel.app/tools/markdown-to-pdf) |
| **HTML To PDF** | Convert HTML markup into formatted printable PDF output locally. | [Open →](https://anything2anything-eight.vercel.app/tools/html-to-pdf) |
| **PDF To HTML** | Extract PDF pages into clean semantic HTML paragraphs. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-to-html) |
| **PDF to Markdown** | Convert extracted PDF headings and paragraphs into clean Markdown. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-to-markdown) |
| **PDF to Excel** | Extract coordinate-aligned PDF rows into Excel-ready CSV spreadsheets. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-to-excel) |
| **PDF To WebP** | Render PDF pages directly as compact WebP images. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-to-webp) |
| **PDF To JPG** | Render PDF pages directly as JPEG images. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-to-jpg) |
| **PDF To PNG** | Render PDF pages directly as crisp lossless PNGs. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-to-png) |

</details>

<details>
<summary><strong>Security & Office Guides (6 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **DOCX to PDF Help** | Extract plain text from .docx XML locally to PDF plus native Word/LibreOffice export guide. | [Open →](https://anything2anything-eight.vercel.app/tools/docx-to-pdf-help) |
| **PPTX to PDF Help** | Extract slide text from .pptx XML locally plus lossless native export instructions. | [Open →](https://anything2anything-eight.vercel.app/tools/pptx-to-pdf-help) |
| **PDF Unlock** | Decrypt .a2aenc PDF containers or inspect pdf-lib browser encryption limits. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-unlock) |
| **PDF Protect** | Transparent pdf-lib AES notice plus local AES-256-GCM encrypted file container wrap. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-protect) |
| **PDF Change Password** | Local AES container re-keying and browser PDF encryption guide. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-change-password) |
| **PDF Restrict** | PDF permissions notice, rasterize-to-prevent-copy flattening, and local AES wrap. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-restrict) |

</details>

<details>
<summary><strong>CAD & Vector Drawings (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **DXF to PDF** *(also in files)* | Convert 2D ASCII .dxf CAD drawings directly into crisp PDF sheets. | [Open →](https://anything2anything-eight.vercel.app/tools/dxf-to-pdf) |

</details>

</details>

<a id="cat-data"></a>
<details>
<summary><strong>[DAT] Data — 38 Tools</strong> · JSON Studio, CSV Studio, YAML, SQL converters, schema validators, charts & mock datasets.</summary>

> **Explore Live Category:** **[https://anything2anything-eight.vercel.app/data](https://anything2anything-eight.vercel.app/data)**

<details>
<summary><strong>All Included Data Controls, Options &amp; Export Formats</strong></summary>

- **JSON Studio**: Switch seamlessly between `Raw`, collapsible `Tree`, `Table`, `YAML`, `CSV`, `TypeScript` interfaces, `SQL` scripts, `JSONPath` queries, `Schema` inference, and structural `Diff`.
- **CSV Studio**: Edit and sort RFC-4180 CSVs, convert delimiters, split/merge columns, deduplicate, audit column types/missing values, and export interactive SVG Bar/Line/Pie charts.
- **Engine `csv-studio`**: Quote-aware RFC-4180 CSV/TSV grid, Sortable/Filterable table, Delimiter converter (`,`, `;`, `Tab`, `|`), Trim & Deduplicate rows, Split Column & Merge Columns, Column Type/Missing/Mismatch Profiler, Interactive Bar/Line/Pie SVG Charts, JSON & SQL `INSERT` export.
- **Engine `json-studio`**: Raw JSON/JSONL editor, Collapsible Tree explorer, Tabular Array grid, Bi-directional YAML (`js-yaml`), CSV export, TypeScript Interface generator, SQL `CREATE`/`INSERT`, JSONPath (`$[*].field`), JSON Schema inference, Structural JSON Diff, Beautify (`2`/`4`/`Tab`), Minify, Sort Keys, Flatten/Unflatten, String Escape/Unescape.
- **Engine `data-stats-mock`**: Count, Sum, Mean, Median, Min/Max, Sample & Population Std Dev, P25/P75/P90/Custom Percentile; Mock Dataset generator (`1–5,000` rows across `uuid`, `name`, `email`, `phone`, `company`, `number`, `boolean`, `date`, `ip`, `color`) in JSON, CSV, or SQL.

</details>

<details>
<summary><strong>JSON Workbench (12 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **JSON Studio** | Raw, Tree, Table, YAML, CSV, TypeScript & JSONPath workbench with JSONL support. | [Open →](https://anything2anything-eight.vercel.app/tools/json-studio) |
| **JSON Formatter** | Beautify, validate, sort keys, and inspect UTF-8 byte length of JSON. | [Open →](https://anything2anything-eight.vercel.app/tools/json-formatter) |
| **JSON Validator** | Validate JSON syntax with exact line/column error reporting. | [Open →](https://anything2anything-eight.vercel.app/tools/json-validator) |
| **JSON Viewer** | Explore nested JSON structures in an interactive collapsible tree. | [Open →](https://anything2anything-eight.vercel.app/tools/json-viewer) |
| **JSON Diff** | Compare two JSON documents structurally ignoring key ordering noise. | [Open →](https://anything2anything-eight.vercel.app/tools/json-diff) |
| **JSON Minifier** | Strip whitespace from JSON payloads to minimize byte size. | [Open →](https://anything2anything-eight.vercel.app/tools/json-minifier) |
| **JSON Sort Keys** | Recursively sort all JSON object keys alphabetically for clean diffs. | [Open →](https://anything2anything-eight.vercel.app/tools/json-sort-keys) |
| **JSON Flatten** | Flatten deeply nested JSON objects into dot-notation key/value pairs. | [Open →](https://anything2anything-eight.vercel.app/tools/json-flatten) |
| **JSON Unflatten** | Expand dot-notation flat JSON keys back into nested objects. | [Open →](https://anything2anything-eight.vercel.app/tools/json-unflatten) |
| **JSON Escape** | Escape special quotes, newlines, and tabs into JSON-safe strings. | [Open →](https://anything2anything-eight.vercel.app/tools/json-escape) |
| **JSON Unescape** | Unescape JSON-encoded string literals back to readable text. | [Open →](https://anything2anything-eight.vercel.app/tools/json-unescape) |
| **JSON Path** | Query nested JSON payloads using dot/bracket/wildcard JSONPath expressions. | [Open →](https://anything2anything-eight.vercel.app/tools/json-path) |

</details>

<details>
<summary><strong>CSV & Delimiters (15 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **CSV To JSON** | Convert RFC-4180 CSV/TSV files into structured JSON arrays locally. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-to-json) |
| **CSV Studio** | Interactive sortable CSV spreadsheet grid with analyzer, chart, SQL & JSON export. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-studio) |
| **CSV Analyzer** | Profile column types, distinct counts, min/max values, and missing cells. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-analyzer) |
| **CSV Cleaner** | Trim cell whitespace, normalize line endings, and clean messy CSV rows. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-cleaner) |
| **CSV Chart** | Plot Bar, Line, or Pie charts directly from CSV columns with PNG/SVG export. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-chart) |
| **CSV Duplicates** | Detect and deduplicate repeated CSV rows by full row or key column. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-duplicates) |
| **CSV Missing** | Find, highlight, fill, or drop rows with empty or null CSV cells. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-missing) |
| **CSV Split Column** | Split a delimited CSV column (like Full Name or tags) into multiple columns. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-split-column) |
| **CSV Merge Columns** | Concatenate two or more CSV columns with a custom separator. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-merge-columns) |
| **CSV Sort Filter** | Filter CSV rows by substring or numeric rules and sort ascending/descending. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-sort-filter) |
| **TSV To CSV** | Convert tab-separated TSV files cleanly into quoted CSV. | [Open →](https://anything2anything-eight.vercel.app/tools/tsv-to-csv) |
| **CSV To TSV** | Convert comma-separated CSV into tab-delimited TSV. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-to-tsv) |
| **CSV Delimiter Converter** | Swap between Comma, Semicolon, Tab, and Pipe CSV delimiters. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-delimiter-converter) |
| **CSV Validator** | Check CSV column consistency and malformed quote escapes across every row. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-validator) |
| **CSV Formatter** | Normalize quotes, headers, and column alignment for CSV files. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-formatter) |

</details>

<details>
<summary><strong>Converters & Schema (6 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **JSON To CSV** | Flatten arrays of JSON objects into RFC-4180 CSV tables. | [Open →](https://anything2anything-eight.vercel.app/tools/json-to-csv) |
| **JSON Schema** | Infer JSON Schema definitions from sample JSON or validate payloads. | [Open →](https://anything2anything-eight.vercel.app/tools/json-schema) |
| **YAML to JSON Converter** | Convert cleanly between YAML and JSON in either direction. | [Open →](https://anything2anything-eight.vercel.app/tools/yaml-to-json) |
| **JSON To TypeScript** | Generate clean TypeScript interfaces automatically from sample JSON. | [Open →](https://anything2anything-eight.vercel.app/tools/json-to-typescript) |
| **CSV To SQL** | Convert CSV rows into SQL CREATE TABLE and INSERT INTO statements. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-to-sql) |
| **JSON To SQL** | Convert JSON object arrays into parameterized SQL CREATE and INSERT scripts. | [Open →](https://anything2anything-eight.vercel.app/tools/json-to-sql) |

</details>

<details>
<summary><strong>Statistics & Mock Data (5 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Statistics Calculator** | Compute mean, median, mode, quartiles, variance, standard deviation, and histogram. | [Open →](https://anything2anything-eight.vercel.app/tools/statistics-calculator) |
| **Standard Deviation** | Calculate sample (n-1) and population (n) standard deviation and variance. | [Open →](https://anything2anything-eight.vercel.app/tools/standard-deviation) |
| **Percentile Calculator** | Compute p10, p25, p50, p75, p90, p95, p99, or any custom percentile. | [Open →](https://anything2anything-eight.vercel.app/tools/percentile-calculator) |
| **Mock Data Generator** | Generate realistic synthetic datasets with custom schemas in JSON, CSV, or SQL. | [Open →](https://anything2anything-eight.vercel.app/tools/mock-data-generator) |
| **Mock CSV** | Generate downloadable mock CSV spreadsheets up to 5,000 rows. | [Open →](https://anything2anything-eight.vercel.app/tools/mock-csv) |

</details>

</details>

<a id="cat-developer"></a>
<details>
<summary><strong>[DEV] Developer — 134 Tools</strong> · JWT, Regex, Diff, HTTP client, cURL, formatters, playgrounds, subnets, Git & encoders.</summary>

> **Explore Live Category:** **[https://anything2anything-eight.vercel.app/developer](https://anything2anything-eight.vercel.app/developer)**

<details>
<summary><strong>All Included Developer Controls, Options &amp; Export Formats</strong></summary>

- **Crypto & Encoding**: Decode/verify/sign HS256 JWTs, compute MD5/SHA/HMAC/CRC32 digests, encode/decode Base64/Base32/Hex/Binary/URL/HTML/Morse/ROT13, inspect UTF-8 code points, and generate UUID v4/v7 + NanoID.
- **Networking, Regex & Playgrounds**: Run live browser `fetch()` requests, convert cURL/Fetch/HTTPie, clean UTM links, split IPv4 CIDRs, test regexes with live highlights, run sandboxed HTML/CSS/JS, and format SQL/YAML/XML/HTML/CSS.
- **Engine `dev-crypto`**: JWT Decode/Expiry/HS256 Verify & Sign, MD5/CRC32/SHA-1/SHA-256/SHA-384/SHA-512/HMAC-SHA256 hashes, Base64/URL/HTML Entities/Hex/8-bit Binary/ASCII/Octal/Base32/ROT13/Caesar/Morse (+ audio playback), Grapheme & UTF-8 Byte Unicode Inspector, Bulk UUID v4/v7 & NanoID generators.
- **Engine `regex-diff`**: ECMAScript RegExp live match highlights, capture groups, replacement preview, match extractor, escape/split, preset patterns (`Email`, `URL`, `ISO Date`, `Hex Color`, `IPv4`, `UUID`); LCS Line-by-Line Unified Diff Checker.
- **Engine `dev-net-code`**: Live `fetch()` HTTP Client (`GET`/`POST`/`PUT`/`PATCH`/`DELETE`), cURL parser & Fetch/HTTPie generator, URL & UTM Builder/Cleaner, IPv4 CIDR Subnet/Splitter/Range-to-CIDR & IPv6 expander, SQL/YAML/XML/HTML/CSS Formatters & Minifiers, Sandboxed HTML/CSS/JS Playground + Code-to-Image PNG, Unix Chmod, Epoch Timestamp, Cron parser, SemVer, Conventional Commit, Branch Slugger, `.gitignore` composer, GitHub URL parser, Live KeyboardEvent Tester, Browser Info, HTTP Status/MIME/Headers/ASCII reference.
- **Engine `data-stats-mock`**: Count, Sum, Mean, Median, Min/Max, Sample & Population Std Dev, P25/P75/P90/Custom Percentile; Mock Dataset generator (`1–5,000` rows across `uuid`, `name`, `email`, `phone`, `company`, `number`, `boolean`, `date`, `ip`, `color`) in JSON, CSV, or SQL.

</details>

<details>
<summary><strong>API, URL & Network (23 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **HTTP Client** | Execute GET/POST/PUT/PATCH/DELETE browser fetch requests with custom headers and JSON body. | [Open →](https://anything2anything-eight.vercel.app/tools/http-client) |
| **cURL Generator** | Build shell-escaped cURL commands from HTTP method, headers, query, and body. | [Open →](https://anything2anything-eight.vercel.app/tools/curl-generator) |
| **cURL Converter** | Parse cURL commands and convert them into JavaScript Fetch, Axios, or HTTPie snippets. | [Open →](https://anything2anything-eight.vercel.app/tools/curl-converter) |
| **Subnet Calculator** | Calculate IPv4 network, broadcast, netmask, wildcard, and usable host range from CIDR. | [Open →](https://anything2anything-eight.vercel.app/tools/subnet-calculator) |
| **HTTP Status Codes** | Searchable reference of 1xx–5xx HTTP status codes, semantics, and cache behavior. | [Open →](https://anything2anything-eight.vercel.app/tools/http-status-codes) |
| **MIME Lookup** | Lookup file extensions and canonical MIME Content-Type headers. | [Open →](https://anything2anything-eight.vercel.app/tools/mime-lookup) |
| **User-Agent Parser** | Decode browser engine, OS, device type, and bot hints from User-Agent strings. | [Open →](https://anything2anything-eight.vercel.app/tools/user-agent-parser) |
| **Browser Info** | Inspect viewport, DPR, timezone, WebGL, WebCrypto, and hardware concurrency locally. | [Open →](https://anything2anything-eight.vercel.app/tools/browser-info) |
| **Keyboard Tester** | Real-time KeyboardEvent inspector showing key, code, keyCode, and modifier flags. | [Open →](https://anything2anything-eight.vercel.app/tools/keyboard-tester) |
| **URL Parser** | Decompose protocol, host, port, pathname, query params, and hash fragments. | [Open →](https://anything2anything-eight.vercel.app/tools/url-parser) |
| **URL Cleaner** | Strip utm_*, fbclid, gclid, igshid, and affiliate tracking parameters. | [Open →](https://anything2anything-eight.vercel.app/tools/url-cleaner) |
| **UTM Cleaner** | Remove marketing UTM parameters while keeping functional query strings. | [Open →](https://anything2anything-eight.vercel.app/tools/utm-cleaner) |
| **Query String Builder** | Visually assemble key-value pairs into properly encoded URL query strings. | [Open →](https://anything2anything-eight.vercel.app/tools/query-string-builder) |
| **Query String Parser** | Parse raw URL query strings into formatted JSON tables. | [Open →](https://anything2anything-eight.vercel.app/tools/query-string-parser) |
| **UTM Builder** | Build campaign-tagged URLs with utm_source, medium, campaign, term, and content. | [Open →](https://anything2anything-eight.vercel.app/tools/utm-builder) |
| **Fetch Generator** | Generate modern async/await fetch() snippets with headers and error handling. | [Open →](https://anything2anything-eight.vercel.app/tools/fetch-generator) |
| **Axios Generator** | Generate ready-to-paste Axios request config snippets. | [Open →](https://anything2anything-eight.vercel.app/tools/axios-generator) |
| **HTTPie Generator** | Generate clean HTTPie CLI command strings. | [Open →](https://anything2anything-eight.vercel.app/tools/httpie-generator) |
| **HTTP Headers Reference** | Browse standard request, response, CORS, and security HTTP headers. | [Open →](https://anything2anything-eight.vercel.app/tools/http-headers-reference) |
| **CIDR Splitter** | Subdivide an IPv4 CIDR block into smaller equal-sized subnets. | [Open →](https://anything2anything-eight.vercel.app/tools/cidr-splitter) |
| **IP Range To CIDR** | Convert start–end IPv4 ranges into minimal CIDR blocks. | [Open →](https://anything2anything-eight.vercel.app/tools/ip-range-to-cidr) |
| **IPv6 Calculator** | Expand, compress, and compute prefix range for IPv6 addresses. | [Open →](https://anything2anything-eight.vercel.app/tools/ipv6-calculator) |
| **IP Converter** | Convert IPv4 addresses across dotted decimal, integer, hex, and binary. | [Open →](https://anything2anything-eight.vercel.app/tools/ip-converter) |

</details>

<details>
<summary><strong>Regex, Diff & Formatters (15 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Regex Tester** | Test ECMAScript regex patterns with live match highlighting, capture groups, and replacement. | [Open →](https://anything2anything-eight.vercel.app/tools/regex-tester) |
| **Diff Checker** | Compare code, JSON, or prose side by side or unified with character highlights. | [Open →](https://anything2anything-eight.vercel.app/tools/diff-checker) |
| **Regex Library** | Curated tested patterns for Email, URL, ISO Date, UUID, IPv4, SemVer, and JWT. | [Open →](https://anything2anything-eight.vercel.app/tools/regex-library) |
| **SQL Formatter** | Format complex SQL queries with uppercase keywords and clean indentation. | [Open →](https://anything2anything-eight.vercel.app/tools/sql-formatter) |
| **Regex Match Extractor** | Extract all regex matches or capture groups into a clean newline or JSON list. | [Open →](https://anything2anything-eight.vercel.app/tools/regex-match-extractor) |
| **SQL Minifier** | Collapse SQL comments and extra whitespace into compact single-line queries. | [Open →](https://anything2anything-eight.vercel.app/tools/sql-minifier) |
| **YAML Formatter** | Parse, validate, and normalize indentation for YAML configuration files. | [Open →](https://anything2anything-eight.vercel.app/tools/yaml-formatter) |
| **XML Formatter** | Pretty-print XML documents with collapsible indentation. | [Open →](https://anything2anything-eight.vercel.app/tools/xml-formatter) |
| **XML Validator** | Check XML well-formedness via DOMParser and report line syntax errors. | [Open →](https://anything2anything-eight.vercel.app/tools/xml-validator) |
| **HTML Formatter** | Prettify HTML markup with clean tag indentation. | [Open →](https://anything2anything-eight.vercel.app/tools/html-formatter) |
| **HTML Minifier** | Strip HTML comments and redundant inter-tag whitespace. | [Open →](https://anything2anything-eight.vercel.app/tools/html-minifier) |
| **CSS Formatter** | Format CSS stylesheets with clean rules and properties. | [Open →](https://anything2anything-eight.vercel.app/tools/css-formatter) |
| **CSS Minifier** | Compress CSS rules and strip comments for production. | [Open →](https://anything2anything-eight.vercel.app/tools/css-minifier) |
| **Regex Escape** | Escape special regular expression metacharacters cleanly. | [Open →](https://anything2anything-eight.vercel.app/tools/regex-escape) |
| **Regex Splitter** | Split text into tokens using any regular expression pattern. | [Open →](https://anything2anything-eight.vercel.app/tools/regex-splitter) |

</details>

<details>
<summary><strong>Encoders, Crypto & IDs (22 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **JWT Decoder** | Decode JWT header, claims, timestamps, and verify HMAC signatures locally. | [Open →](https://anything2anything-eight.vercel.app/tools/jwt-decoder) |
| **Base64 Encoder & Decoder** | UTF-8 safe Base64 and URL-safe Base64 encoding and decoding. | [Open →](https://anything2anything-eight.vercel.app/tools/base64-encode-decode) |
| **UUID Generator** | Bulk generate cryptographically random UUID v4 and time-ordered UUID v7 identifiers. | [Open →](https://anything2anything-eight.vercel.app/tools/uuid-generator) |
| **Hash Generator** | Compute SHA-256, SHA-512, SHA-1, MD5, CRC32, and HMAC digests via Web Crypto. | [Open →](https://anything2anything-eight.vercel.app/tools/hash-generator) |
| **Base64 Decode** | Decode Base64 and URL-safe Base64 payloads back to UTF-8 text. | [Open →](https://anything2anything-eight.vercel.app/tools/base64-decode) |
| **URL Encoder** | Percent-encode strings safely with encodeURIComponent. | [Open →](https://anything2anything-eight.vercel.app/tools/url-encoder) |
| **URL Decoder** | Decode percent-encoded URLs and query parameters. | [Open →](https://anything2anything-eight.vercel.app/tools/url-decoder) |
| **HTML Entities Encoder** | Escape <, >, &, quotes, and Unicode symbols into safe HTML entities. | [Open →](https://anything2anything-eight.vercel.app/tools/html-entities) |
| **HTML Decode** | Decode named and numeric HTML character entities back to plain text. | [Open →](https://anything2anything-eight.vercel.app/tools/html-decode) |
| **NanoID Generator** | Generate URL-friendly NanoID strings with custom alphabet and length. | [Open →](https://anything2anything-eight.vercel.app/tools/nanoid-generator) |
| **Hex Encoder** | Convert UTF-8 text into spaced or raw hexadecimal byte strings. | [Open →](https://anything2anything-eight.vercel.app/tools/hex-encoder) |
| **Hex Decoder** | Convert hexadecimal byte strings back into UTF-8 text. | [Open →](https://anything2anything-eight.vercel.app/tools/hex-decoder) |
| **Binary Converter** | Convert text to 8-bit binary strings and binary back to text. | [Open →](https://anything2anything-eight.vercel.app/tools/binary-converter) |
| **ASCII Converter** | Convert between characters and decimal ASCII / byte codes. | [Open →](https://anything2anything-eight.vercel.app/tools/ascii-converter) |
| **Octal Converter** | Convert text bytes to octal representations and back. | [Open →](https://anything2anything-eight.vercel.app/tools/octal-converter) |
| **Unicode Converter** | Convert text to \uXXXX and \u{X} JavaScript/CSS Unicode escape sequences. | [Open →](https://anything2anything-eight.vercel.app/tools/unicode-converter) |
| **Code Point Converter** | Convert between characters and U+XXXX Unicode code points. | [Open →](https://anything2anything-eight.vercel.app/tools/code-point-converter) |
| **Base32 Encoder** | RFC 4648 Base32 encode and decode for TOTP secrets and identifiers. | [Open →](https://anything2anything-eight.vercel.app/tools/base32-encoder) |
| **ROT13** | Apply symmetric ROT13 and configurable Caesar shift ciphers. | [Open →](https://anything2anything-eight.vercel.app/tools/rot13) |
| **Morse Code** | Translate text to International Morse Code with audio playback. | [Open →](https://anything2anything-eight.vercel.app/tools/morse-code) |
| **Unicode Inspector** | Inspect every grapheme, U+ code point, UTF-8 hex bytes, and zero-width characters. | [Open →](https://anything2anything-eight.vercel.app/tools/unicode-inspector) |
| **JWT Generator** | Sign real HS256/HS384/HS512 JSON Web Tokens locally using Web Crypto. | [Open →](https://anything2anything-eight.vercel.app/tools/jwt-generator) |

</details>

<details>
<summary><strong>Git, SemVer & CLI (11 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Chmod Calculator** | Interactive Unix file permission matrix converting rwxr-xr-x to octal 755. | [Open →](https://anything2anything-eight.vercel.app/tools/chmod-calculator) |
| **Timestamp Converter** | Convert Unix seconds/milliseconds to ISO-8601, UTC, local time, and relative offsets. | [Open →](https://anything2anything-eight.vercel.app/tools/timestamp-converter) |
| **Cron Expression Helper** | Parse 5-field cron schedules into human-readable descriptions and next run timestamps. | [Open →](https://anything2anything-eight.vercel.app/tools/cron-expression-helper) |
| **Git Commands** | Interactive Git command cheatsheet for rebase, cherry-pick, bisect, stash, and reset. | [Open →](https://anything2anything-eight.vercel.app/tools/git-commands) |
| **ASCII Table** | Searchable 0–127 ASCII character, decimal, hex, binary, and control-char table. | [Open →](https://anything2anything-eight.vercel.app/tools/ascii-table) |
| **.gitignore Generator** | Compose clean .gitignore files for Node, Python, Rust, Go, Java, macOS, and Windows. | [Open →](https://anything2anything-eight.vercel.app/tools/gitignore-generator) |
| **Conventional Commit** | Build spec-compliant Conventional Commit messages (feat/fix/chore/breaking). | [Open →](https://anything2anything-eight.vercel.app/tools/conventional-commit) |
| **Git Branch Name** | Generate clean normalized Git branch slugs from ticket IDs and titles. | [Open →](https://anything2anything-eight.vercel.app/tools/git-branch-name) |
| **SemVer Calculator** | Bump major, minor, patch, and prerelease versions and test caret/tilde ranges. | [Open →](https://anything2anything-eight.vercel.app/tools/semver-calculator) |
| **SemVer Parser** | Parse major, minor, patch, prerelease, and build metadata tokens. | [Open →](https://anything2anything-eight.vercel.app/tools/semver-parser) |
| **GitHub URL Parser** | Extract owner, repo, branch, path, raw file URL, and git clone commands from GitHub URLs. | [Open →](https://anything2anything-eight.vercel.app/tools/github-url-parser) |

</details>

<details>
<summary><strong>Playgrounds & Code Export (4 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **HTML Playground** | Live sandboxed HTML/CSS/JS preview editor inside your browser. | [Open →](https://anything2anything-eight.vercel.app/tools/html-playground) |
| **CSS Playground** | Interactive CSS live preview sandbox with instant element styling. | [Open →](https://anything2anything-eight.vercel.app/tools/css-playground) |
| **JavaScript Playground** | Execute isolated JavaScript snippets in a sandboxed runner with console log capture. | [Open →](https://anything2anything-eight.vercel.app/tools/javascript-playground) |
| **Code To Image** | Render syntax-styled code inside a Cyber Terminal frame and export crisp PNG. | [Open →](https://anything2anything-eight.vercel.app/tools/code-to-image) |

</details>

<details>
<summary><strong>Mockups, Frames & Icons (3 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Favicon Generator** *(also in images)* | Build 16px–512px PNGs, multi-res .ico, and webmanifest ZIP from one logo. | [Open →](https://anything2anything-eight.vercel.app/tools/favicon-generator) |
| **App Icon Generator** *(also in images)* | Generate iOS, Android, PWA, and desktop icon size bundles in a ZIP. | [Open →](https://anything2anything-eight.vercel.app/tools/app-icon-generator) |
| **Sprite Sheet Generator** *(also in images)* | Pack multiple frames into a game-ready sprite sheet PNG plus JSON atlas. | [Open →](https://anything2anything-eight.vercel.app/tools/sprite-sheet-generator) |

</details>

<details>
<summary><strong>Metadata & Utilities (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Placeholder Image** *(also in images)* | Generate custom W×H PNG or SVG placeholder images with labels. | [Open →](https://anything2anything-eight.vercel.app/tools/placeholder-image) |
| **Image To Base64** *(also in images)* | Encode images into Base64 strings, Data URIs, and CSS background snippets. | [Open →](https://anything2anything-eight.vercel.app/tools/image-to-base64) |

</details>

<details>
<summary><strong>Convert To & From PDF (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **HTML To PDF** *(also in pdf)* | Convert HTML markup into formatted printable PDF output locally. | [Open →](https://anything2anything-eight.vercel.app/tools/html-to-pdf) |

</details>

<details>
<summary><strong>JSON Workbench (12 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **JSON Studio** *(also in data)* | Raw, Tree, Table, YAML, CSV, TypeScript & JSONPath workbench with JSONL support. | [Open →](https://anything2anything-eight.vercel.app/tools/json-studio) |
| **JSON Formatter** *(also in data)* | Beautify, validate, sort keys, and inspect UTF-8 byte length of JSON. | [Open →](https://anything2anything-eight.vercel.app/tools/json-formatter) |
| **JSON Validator** *(also in data)* | Validate JSON syntax with exact line/column error reporting. | [Open →](https://anything2anything-eight.vercel.app/tools/json-validator) |
| **JSON Viewer** *(also in data)* | Explore nested JSON structures in an interactive collapsible tree. | [Open →](https://anything2anything-eight.vercel.app/tools/json-viewer) |
| **JSON Diff** *(also in data)* | Compare two JSON documents structurally ignoring key ordering noise. | [Open →](https://anything2anything-eight.vercel.app/tools/json-diff) |
| **JSON Minifier** *(also in data)* | Strip whitespace from JSON payloads to minimize byte size. | [Open →](https://anything2anything-eight.vercel.app/tools/json-minifier) |
| **JSON Sort Keys** *(also in data)* | Recursively sort all JSON object keys alphabetically for clean diffs. | [Open →](https://anything2anything-eight.vercel.app/tools/json-sort-keys) |
| **JSON Flatten** *(also in data)* | Flatten deeply nested JSON objects into dot-notation key/value pairs. | [Open →](https://anything2anything-eight.vercel.app/tools/json-flatten) |
| **JSON Unflatten** *(also in data)* | Expand dot-notation flat JSON keys back into nested objects. | [Open →](https://anything2anything-eight.vercel.app/tools/json-unflatten) |
| **JSON Escape** *(also in data)* | Escape special quotes, newlines, and tabs into JSON-safe strings. | [Open →](https://anything2anything-eight.vercel.app/tools/json-escape) |
| **JSON Unescape** *(also in data)* | Unescape JSON-encoded string literals back to readable text. | [Open →](https://anything2anything-eight.vercel.app/tools/json-unescape) |
| **JSON Path** *(also in data)* | Query nested JSON payloads using dot/bracket/wildcard JSONPath expressions. | [Open →](https://anything2anything-eight.vercel.app/tools/json-path) |

</details>

<details>
<summary><strong>Converters & Schema (7 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **JSON Schema** *(also in data)* | Infer JSON Schema definitions from sample JSON or validate payloads. | [Open →](https://anything2anything-eight.vercel.app/tools/json-schema) |
| **YAML to JSON Converter** *(also in data)* | Convert cleanly between YAML and JSON in either direction. | [Open →](https://anything2anything-eight.vercel.app/tools/yaml-to-json) |
| **JSON To TypeScript** *(also in data)* | Generate clean TypeScript interfaces automatically from sample JSON. | [Open →](https://anything2anything-eight.vercel.app/tools/json-to-typescript) |
| **CSV To SQL** *(also in data)* | Convert CSV rows into SQL CREATE TABLE and INSERT INTO statements. | [Open →](https://anything2anything-eight.vercel.app/tools/csv-to-sql) |
| **JSON To SQL** *(also in data)* | Convert JSON object arrays into parameterized SQL CREATE and INSERT scripts. | [Open →](https://anything2anything-eight.vercel.app/tools/json-to-sql) |
| **SQL Insert Generator** | Turn tab/comma data or JSON into clean multi-row SQL INSERT statements. | [Open →](https://anything2anything-eight.vercel.app/tools/sql-insert-generator) |
| **SQL In Clause** | Convert lists of IDs or strings into formatted SQL IN (...) clauses. | [Open →](https://anything2anything-eight.vercel.app/tools/sql-in-clause) |

</details>

<details>
<summary><strong>Statistics & Mock Data (3 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Mock Data Generator** *(also in data)* | Generate realistic synthetic datasets with custom schemas in JSON, CSV, or SQL. | [Open →](https://anything2anything-eight.vercel.app/tools/mock-data-generator) |
| **Mock CSV** *(also in data)* | Generate downloadable mock CSV spreadsheets up to 5,000 rows. | [Open →](https://anything2anything-eight.vercel.app/tools/mock-csv) |
| **Mock JSON** | Generate realistic mock JSON arrays with customizable typed fields. | [Open →](https://anything2anything-eight.vercel.app/tools/mock-json) |

</details>

<details>
<summary><strong>Case & Cleaning (13 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Slug Generator** *(also in text)* | Convert titles into clean lowercase URL-friendly slugs. | [Open →](https://anything2anything-eight.vercel.app/tools/slug-generator) |
| **Camel Case** *(also in text)* | Convert identifiers or phrases to camelCase. | [Open →](https://anything2anything-eight.vercel.app/tools/camel-case) |
| **Pascal Case** *(also in text)* | Convert identifiers or phrases to PascalCase. | [Open →](https://anything2anything-eight.vercel.app/tools/pascal-case) |
| **Snake Case** *(also in text)* | Convert identifiers or phrases to snake_case. | [Open →](https://anything2anything-eight.vercel.app/tools/snake-case) |
| **Kebab Case** *(also in text)* | Convert identifiers or phrases to kebab-case. | [Open →](https://anything2anything-eight.vercel.app/tools/kebab-case) |
| **Whitespace Visualizer** *(also in text)* | Reveal hidden spaces, tabs, CRLF/LF endings, and zero-width Unicode chars. | [Open →](https://anything2anything-eight.vercel.app/tools/whitespace-visualizer) |
| **Constant Case** *(also in text)* | Convert text to SCREAMING_SNAKE_CASE constants. | [Open →](https://anything2anything-eight.vercel.app/tools/constant-case) |
| **Dot Case** *(also in text)* | Convert phrases to dot.case property keys. | [Open →](https://anything2anything-eight.vercel.app/tools/dot-case) |
| **Path Case** *(also in text)* | Convert phrases to slash-separated path/case strings. | [Open →](https://anything2anything-eight.vercel.app/tools/path-case) |
| **Lowercase** *(also in text)* | Convert all characters cleanly to lowercase. | [Open →](https://anything2anything-eight.vercel.app/tools/lowercase) |
| **Uppercase** *(also in text)* | Convert all characters cleanly to UPPERCASE. | [Open →](https://anything2anything-eight.vercel.app/tools/uppercase) |
| **Title Case** *(also in text)* | Format headings using smart Title Case capitalization rules. | [Open →](https://anything2anything-eight.vercel.app/tools/title-case) |
| **Sentence Case** *(also in text)* | Capitalize the first letter of each sentence cleanly. | [Open →](https://anything2anything-eight.vercel.app/tools/sentence-case) |

</details>

<details>
<summary><strong>Color & Accessibility (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Color Tools** *(also in design)* | Convert HEX/RGB/HSL/HSV, test WCAG contrast, harmonies, tints/shades, and palettes. | [Open →](https://anything2anything-eight.vercel.app/tools/color-tools) |
| **Contrast Checker** *(also in design)* | Verify WCAG 2.1 AA/AAA text contrast ratios with automatic accessible color suggestions. | [Open →](https://anything2anything-eight.vercel.app/tools/contrast-checker) |

</details>

<details>
<summary><strong>Typography & Responsive (5 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Clamp Generator** *(also in design)* | Calculate fluid CSS clamp(min, preferred, max) across min and max viewports. | [Open →](https://anything2anything-eight.vercel.app/tools/clamp-generator) |
| **PX To REM** *(also in design)* | Convert pixel values to REM/EM units with customizable root base size. | [Open →](https://anything2anything-eight.vercel.app/tools/px-to-rem) |
| **Viewport Calculator** *(also in design)* | Convert pixel measurements to vw/vh units for any screen resolution. | [Open →](https://anything2anything-eight.vercel.app/tools/viewport-calculator) |
| **Grid Calculator** *(also in design)* | Calculate exact column widths, gutters, and CSS Grid templates from container width. | [Open →](https://anything2anything-eight.vercel.app/tools/grid-calculator) |
| **Golden Ratio** *(also in design)* | Compute 1.618 golden-ratio layout splits, type steps, and dimensions. | [Open →](https://anything2anything-eight.vercel.app/tools/golden-ratio) |

</details>

<details>
<summary><strong>Inspectors & Hashing (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **File Hash** *(also in files)* | Compute SHA-256, SHA-512, SHA-1, and MD5 checksums of large local files. | [Open →](https://anything2anything-eight.vercel.app/tools/file-hash) |
| **Hex Viewer** *(also in files)* | Inspect raw binary files byte-by-byte in paginated 16-byte hex + ASCII rows. | [Open →](https://anything2anything-eight.vercel.app/tools/hex-viewer) |

</details>

<details>
<summary><strong>Date, Time & Timers (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Unix Timestamp Tool** *(also in utilities)* | Convert Unix epoch timestamps to human dates and live ticking epoch clock. | [Open →](https://anything2anything-eight.vercel.app/tools/unix-timestamp-tool) |

</details>

<details>
<summary><strong>Unit & Number Converters (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Number Base Converter** *(also in utilities)* | Convert numbers simultaneously across Binary (2), Octal (8), Decimal (10), and Hex (16). | [Open →](https://anything2anything-eight.vercel.app/tools/number-base-converter) |

</details>

<details>
<summary><strong>Image & Banner Makers (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **OG Image Maker** *(also in social)* | Create crisp 1200×630 Open Graph link preview cards with custom headlines. | [Open →](https://anything2anything-eight.vercel.app/tools/og-image-maker) |

</details>

<details>
<summary><strong>Passwords, Keys & 2FA (6 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **TOTP Generator** *(also in security)* | Compute RFC 6238 6/8-digit 2FA authenticator codes live from Base32 secrets. | [Open →](https://anything2anything-eight.vercel.app/tools/totp-generator) |
| **SSH Key Generator** *(also in security)* | Generate SSH Ed25519 / RSA key pairs locally in OpenSSH + PKCS#8 PEM format. | [Open →](https://anything2anything-eight.vercel.app/tools/ssh-key-generator) |
| **RSA Key Generator** *(also in security)* | Generate 2048/4096-bit RSA public/private PEM keys via SubtleCrypto. | [Open →](https://anything2anything-eight.vercel.app/tools/rsa-key-generator) |
| **Key Pair Generator** *(also in security)* | Generate ECDSA P-256/P-384, RSA, or Ed25519 asymmetric key pairs locally. | [Open →](https://anything2anything-eight.vercel.app/tools/key-pair-generator) |
| **Secret Generator** *(also in security)* | Generate high-entropy API keys, JWT secrets, and encryption tokens. | [Open →](https://anything2anything-eight.vercel.app/tools/secret-generator) |
| **Random String** *(also in security)* | Generate cryptographically random alphanumeric/custom-charset strings. | [Open →](https://anything2anything-eight.vercel.app/tools/random-string) |

</details>

</details>

<a id="cat-text"></a>
<details>
<summary><strong>[TXT] Text — 68 Tools</strong> · Markdown editor, word counters, case converters, extractors, redactors & Unicode styles.</summary>

> **Explore Live Category:** **[https://anything2anything-eight.vercel.app/text](https://anything2anything-eight.vercel.app/text)**

<details>
<summary><strong>All Included Text Controls, Options &amp; Export Formats</strong></summary>

- **Markdown & Text Workbench**: Live sanitized GFM Markdown preview, 6-metric counter, 10+ case conversions, line sorting/deduping/shuffling, regex-free extractors (URLs, emails, hashtags, phones), PII redaction, and Unicode stylized fonts.
- **Engine `text-markdown`**: GFM Markdown editor + DOMPurify sanitized live HTML preview, 6-metric telemetry (`Chars`, `Words`, `Lines`, `Sentences`, `Paragraphs`, `Read Time`), 10+ Case converters, Find/Replace, Dedupe/Sort/Reverse/Shuffle/Trim/Strip-HTML/Line-Numbers/Whitespace Visualizer, URL/Email/Hashtag/Mention/Number/Phone extractors, Word Frequency analyzer, PII Text Redactor, Unicode Bold/Italic/Cursive/SmallCaps/Bubble/Strike/Upside-Down, Lorem Ipsum.
- **Engine `regex-diff`**: ECMAScript RegExp live match highlights, capture groups, replacement preview, match extractor, escape/split, preset patterns (`Email`, `URL`, `ISO Date`, `Hex Color`, `IPv4`, `UUID`); LCS Line-by-Line Unified Diff Checker.

</details>

<details>
<summary><strong>Markdown & HTML (8 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Markdown Editor** | Split-pane GFM Markdown editor with live sanitized HTML preview, TOC & metrics. | [Open →](https://anything2anything-eight.vercel.app/tools/markdown-editor) |
| **Markdown Preview** | Instant sanitized GFM Markdown viewer with word count and PDF/HTML export. | [Open →](https://anything2anything-eight.vercel.app/tools/markdown-preview) |
| **Markdown To HTML** | Compile Markdown documents into clean semantic HTML source. | [Open →](https://anything2anything-eight.vercel.app/tools/markdown-to-html) |
| **HTML To Markdown** | Convert HTML headings, links, lists, and code blocks cleanly into Markdown. | [Open →](https://anything2anything-eight.vercel.app/tools/html-to-markdown) |
| **Markdown TOC** | Auto-generate a nested Markdown Table of Contents from document headings. | [Open →](https://anything2anything-eight.vercel.app/tools/markdown-toc) |
| **Markdown Link Extractor** | Extract every Markdown inline and reference link into a clean table. | [Open →](https://anything2anything-eight.vercel.app/tools/markdown-link-extractor) |
| **Markdown Formatter** | Normalize Markdown heading spacing, bullet styles, and blank lines. | [Open →](https://anything2anything-eight.vercel.app/tools/markdown-formatter) |
| **Markdown Diff** | Compare two revisions of Markdown side by side. | [Open →](https://anything2anything-eight.vercel.app/tools/markdown-diff) |

</details>

<details>
<summary><strong>Counters & Analysis (9 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Text Analyzer** | Inspect words, characters, sentences, paragraphs, reading time, and top word frequency. | [Open →](https://anything2anything-eight.vercel.app/tools/text-analyzer) |
| **Word Counter** | Real-time word, character (with/without spaces), sentence, and reading-time counter. | [Open →](https://anything2anything-eight.vercel.app/tools/word-counter) |
| **Character Counter** | Track exact character, byte, and line lengths live. | [Open →](https://anything2anything-eight.vercel.app/tools/character-counter) |
| **Reading Time** | Estimate silent reading and aloud speaking duration from any article. | [Open →](https://anything2anything-eight.vercel.app/tools/reading-time) |
| **Duplicate Word Finder** | Spot consecutive accidental duplicate words and top repeated terms. | [Open →](https://anything2anything-eight.vercel.app/tools/duplicate-word-finder) |
| **Repeated Phrase Finder** | Find recurring 2-word and 3-word n-gram phrases across articles. | [Open →](https://anything2anything-eight.vercel.app/tools/repeated-phrase-finder) |
| **Sentence Counter** | Count sentences and average words per sentence. | [Open →](https://anything2anything-eight.vercel.app/tools/sentence-counter) |
| **Paragraph Counter** | Count paragraphs and inspect average paragraph length. | [Open →](https://anything2anything-eight.vercel.app/tools/paragraph-counter) |
| **Line Counter** | Count total, non-empty, and blank lines. | [Open →](https://anything2anything-eight.vercel.app/tools/line-counter) |

</details>

<details>
<summary><strong>Case & Cleaning (20 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Text Cleaner** | Normalize whitespace, smart quotes, empty lines, and strip HTML tags in one pass. | [Open →](https://anything2anything-eight.vercel.app/tools/text-cleaner) |
| **Case Converter** | Convert text across camelCase, PascalCase, snake_case, kebab-case, Title, and more. | [Open →](https://anything2anything-eight.vercel.app/tools/case-converter) |
| **Slug Generator** | Convert titles into clean lowercase URL-friendly slugs. | [Open →](https://anything2anything-eight.vercel.app/tools/slug-generator) |
| **Lorem Ipsum** | Generate customizable paragraphs, sentences, or words of Lorem Ipsum placeholder text. | [Open →](https://anything2anything-eight.vercel.app/tools/lorem-ipsum) |
| **Camel Case** | Convert identifiers or phrases to camelCase. | [Open →](https://anything2anything-eight.vercel.app/tools/camel-case) |
| **Pascal Case** | Convert identifiers or phrases to PascalCase. | [Open →](https://anything2anything-eight.vercel.app/tools/pascal-case) |
| **Snake Case** | Convert identifiers or phrases to snake_case. | [Open →](https://anything2anything-eight.vercel.app/tools/snake-case) |
| **Kebab Case** | Convert identifiers or phrases to kebab-case. | [Open →](https://anything2anything-eight.vercel.app/tools/kebab-case) |
| **Whitespace Visualizer** | Reveal hidden spaces, tabs, CRLF/LF endings, and zero-width Unicode chars. | [Open →](https://anything2anything-eight.vercel.app/tools/whitespace-visualizer) |
| **Trim Whitespace** | Trim leading and trailing spaces from every line. | [Open →](https://anything2anything-eight.vercel.app/tools/trim-whitespace) |
| **Remove Extra Spaces** | Collapse consecutive spaces and tabs into single spaces. | [Open →](https://anything2anything-eight.vercel.app/tools/remove-extra-spaces) |
| **Strip HTML Tags** | Strip HTML markup tags safely and extract clean readable text. | [Open →](https://anything2anything-eight.vercel.app/tools/strip-html-tags) |
| **Smart Quotes** | Convert between straight ASCII quotes and typographic curly quotes. | [Open →](https://anything2anything-eight.vercel.app/tools/smart-quotes) |
| **Constant Case** | Convert text to SCREAMING_SNAKE_CASE constants. | [Open →](https://anything2anything-eight.vercel.app/tools/constant-case) |
| **Dot Case** | Convert phrases to dot.case property keys. | [Open →](https://anything2anything-eight.vercel.app/tools/dot-case) |
| **Path Case** | Convert phrases to slash-separated path/case strings. | [Open →](https://anything2anything-eight.vercel.app/tools/path-case) |
| **Lowercase** | Convert all characters cleanly to lowercase. | [Open →](https://anything2anything-eight.vercel.app/tools/lowercase) |
| **Uppercase** | Convert all characters cleanly to UPPERCASE. | [Open →](https://anything2anything-eight.vercel.app/tools/uppercase) |
| **Title Case** | Format headings using smart Title Case capitalization rules. | [Open →](https://anything2anything-eight.vercel.app/tools/title-case) |
| **Sentence Case** | Capitalize the first letter of each sentence cleanly. | [Open →](https://anything2anything-eight.vercel.app/tools/sentence-case) |

</details>

<details>
<summary><strong>Line & Extract Ops (14 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Text Diff** | Compare two blocks of text line-by-line with inline diff highlights. | [Open →](https://anything2anything-eight.vercel.app/tools/text-diff) |
| **Find Replace** | Find and replace plain strings or regex patterns with match count readout. | [Open →](https://anything2anything-eight.vercel.app/tools/find-replace) |
| **Remove Duplicate Lines** | Deduplicate repeated lines with optional case-sensitivity toggle. | [Open →](https://anything2anything-eight.vercel.app/tools/remove-duplicate-lines) |
| **Sort Lines** | Sort lines alphabetically, numerically, by length, or naturally. | [Open →](https://anything2anything-eight.vercel.app/tools/sort-lines) |
| **Reverse Lines** | Invert line ordering from bottom to top. | [Open →](https://anything2anything-eight.vercel.app/tools/reverse-lines) |
| **Remove Empty Lines** | Strip blank or whitespace-only lines from text. | [Open →](https://anything2anything-eight.vercel.app/tools/remove-empty-lines) |
| **Extract Urls** | Extract all http/https URLs from pasted text or logs. | [Open →](https://anything2anything-eight.vercel.app/tools/extract-urls) |
| **Extract Emails** | Extract unique email addresses from documents or transcripts. | [Open →](https://anything2anything-eight.vercel.app/tools/extract-emails) |
| **Extract Hashtags** | Pull all #hashtags from social captions or posts. | [Open →](https://anything2anything-eight.vercel.app/tools/extract-hashtags) |
| **Extract Mentions** | Extract all @mentions cleanly into a deduplicated list. | [Open →](https://anything2anything-eight.vercel.app/tools/extract-mentions) |
| **Line Numbers** | Prepend padded line numbers to text blocks or code. | [Open →](https://anything2anything-eight.vercel.app/tools/line-numbers) |
| **Shuffle Lines** | Randomly shuffle lines using Fisher-Yates randomization. | [Open →](https://anything2anything-eight.vercel.app/tools/shuffle-lines) |
| **Extract Numbers** | Extract integers, decimals, and negative numbers from text. | [Open →](https://anything2anything-eight.vercel.app/tools/extract-numbers) |
| **Extract Phone Numbers** | Detect and extract international and local phone number formats. | [Open →](https://anything2anything-eight.vercel.app/tools/extract-phone-numbers) |

</details>

<details>
<summary><strong>Metadata & Utilities (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Image To ASCII** *(also in images)* | Convert any photo into monospace ASCII art with adjustable character ramps. | [Open →](https://anything2anything-eight.vercel.app/tools/image-to-ascii) |

</details>

<details>
<summary><strong>Convert To & From PDF (3 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **PDF To Text** *(also in pdf)* | Extract clean plain text from multi-page PDFs with zero uploads. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-to-text) |
| **Text To PDF** *(also in pdf)* | Generate clean multi-page wrapped PDF documents from plain text. | [Open →](https://anything2anything-eight.vercel.app/tools/text-to-pdf) |
| **Markdown To PDF** *(also in pdf)* | Format Markdown headings, lists, and code blocks into a clean downloadable PDF. | [Open →](https://anything2anything-eight.vercel.app/tools/markdown-to-pdf) |

</details>

<details>
<summary><strong>Encoders, Crypto & IDs (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Unicode Inspector** *(also in developer)* | Inspect every grapheme, U+ code point, UTF-8 hex bytes, and zero-width characters. | [Open →](https://anything2anything-eight.vercel.app/tools/unicode-inspector) |

</details>

<details>
<summary><strong>Fancy Unicode & Social (10 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Fancy Text Generator** | Convert plain text into Unicode Bold, Italic, Script, Bubble, and Small Caps. | [Open →](https://anything2anything-eight.vercel.app/tools/fancy-text-generator) |
| **Bold Text Generator** | Generate Unicode mathematical bold characters for social bios and posts. | [Open →](https://anything2anything-eight.vercel.app/tools/bold-text-generator) |
| **Italic Text Generator** | Generate Unicode mathematical italic characters. | [Open →](https://anything2anything-eight.vercel.app/tools/italic-text-generator) |
| **Cursive Text Generator** | Convert text into flowing Unicode mathematical script characters. | [Open →](https://anything2anything-eight.vercel.app/tools/cursive-text-generator) |
| **Strikethrough Text** | Apply Unicode combining strikethrough overlays to plain text. | [Open →](https://anything2anything-eight.vercel.app/tools/strikethrough-text) |
| **Upside Down Text** | Flip text upside-down and reverse characters using Unicode glyphs. | [Open →](https://anything2anything-eight.vercel.app/tools/upside-down-text) |
| **Small Caps Text** | Convert lowercase letters to crisp Unicode small-cap glyphs. | [Open →](https://anything2anything-eight.vercel.app/tools/small-caps-text) |
| **Bubble Text** | Wrap characters inside Unicode enclosed circle glyphs. | [Open →](https://anything2anything-eight.vercel.app/tools/bubble-text) |
| **Fancy To Plain Text** | Normalize stylized Unicode math/script letters back into clean ASCII. | [Open →](https://anything2anything-eight.vercel.app/tools/fancy-to-plain-text) |
| **Text Redactor** | Automatically mask emails, phones, IPs, cards, SSNs, or custom patterns locally. | [Open →](https://anything2anything-eight.vercel.app/tools/text-redactor) |

</details>

<details>
<summary><strong>Encryption & Hashing (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Encrypt Text** *(also in security)* | Encrypt sensitive notes locally with PBKDF2 + AES-256-GCM authenticated encryption. | [Open →](https://anything2anything-eight.vercel.app/tools/encrypt-text) |
| **Decrypt Text** *(also in security)* | Decrypt AES-256-GCM encrypted text payloads strictly in RAM. | [Open →](https://anything2anything-eight.vercel.app/tools/decrypt-text) |

</details>

</details>

<a id="cat-design"></a>
<details>
<summary><strong>[DSN] Design — 45 Tools</strong> · Color palettes, WCAG contrast, gradients, CSS shadows, glassmorphism, SVG & type scales.</summary>

> **Explore Live Category:** **[https://anything2anything-eight.vercel.app/design](https://anything2anything-eight.vercel.app/design)**

<details>
<summary><strong>All Included Design Controls, Options &amp; Export Formats</strong></summary>

- **Color, CSS & SVG Lab**: Explore HSL/RGB/HEX harmonies & 8-step tint/shade ramps, verify WCAG AA/AAA contrast, build gradients/shadows/glassmorphism/neumorphism/brutalism/blobs, compute fluid `clamp()` & type scales, inspect `.ttf/.otf/.woff` fonts, and optimize SVGs.
- **Engine `design-studio`**: HSL/RGB/HEX sliders + Randomizer, Harmonies & 8-step Tint/Shade ramps, WCAG 2.1 AA/AAA Contrast Checker, Linear Gradient, Box Shadow, Organic Border Radius, Glassmorphism, Neumorphism, Neo-Brutalism, Blob CSS, Fluid `clamp()`, Type Scale ratios, Local `.ttf/.otf/.woff` `FontFace` Inspector, SVG Optimizer & Live Preview.

</details>

<details>
<summary><strong>Color & Accessibility (4 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Color Tools** | Convert HEX/RGB/HSL/HSV, test WCAG contrast, harmonies, tints/shades, and palettes. | [Open →](https://anything2anything-eight.vercel.app/tools/color-tools) |
| **Palette Generator** | Lock swatches and generate cohesive multi-color UI palettes with CSS/JSON export. | [Open →](https://anything2anything-eight.vercel.app/tools/palette-generator) |
| **Contrast Checker** | Verify WCAG 2.1 AA/AAA text contrast ratios with automatic accessible color suggestions. | [Open →](https://anything2anything-eight.vercel.app/tools/contrast-checker) |
| **Color Blindness Simulator** | Simulate Protanopia, Deuteranopia, Tritanopia, and Achromatopsia on UI palettes. | [Open →](https://anything2anything-eight.vercel.app/tools/color-blindness-simulator) |

</details>

<details>
<summary><strong>CSS Effects & Layout (9 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Gradient Generator** | Build linear, radial, and conic CSS gradients with multi-stop controls. | [Open →](https://anything2anything-eight.vercel.app/tools/gradient-generator) |
| **CSS Shadow** | Craft multi-layered smooth box-shadow presets with live preview and CSS export. | [Open →](https://anything2anything-eight.vercel.app/tools/css-shadow) |
| **Border Radius** | Design asymmetric organic 8-value CSS border-radius shapes visually. | [Open →](https://anything2anything-eight.vercel.app/tools/border-radius) |
| **Text Shadow Generator** | Layer neon, glow, and crisp editorial CSS text-shadows visually. | [Open →](https://anything2anything-eight.vercel.app/tools/text-shadow-generator) |
| **Glassmorphism Generator** | Tune backdrop blur, translucency, border glow, and export CSS. | [Open →](https://anything2anything-eight.vercel.app/tools/glassmorphism-generator) |
| **Neumorphism Generator** | Generate soft extruded UI surfaces with dual opposing shadows. | [Open →](https://anything2anything-eight.vercel.app/tools/neumorphism-generator) |
| **Neo Brutalism Generator** | Configure hard offset shadows, thick borders, and punchy contrast CSS. | [Open →](https://anything2anything-eight.vercel.app/tools/neo-brutalism-generator) |
| **CSS Button Generator** | Design interactive hover/active button styles and export clean CSS. | [Open →](https://anything2anything-eight.vercel.app/tools/css-button-generator) |
| **CSS Blob Generator** | Create smooth organic SVG/CSS blobs with adjustable complexity and export. | [Open →](https://anything2anything-eight.vercel.app/tools/css-blob-generator) |

</details>

<details>
<summary><strong>Typography & Responsive (10 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Type Scale** | Calculate modular typographic scales (Major Third, Golden Ratio, Perfect Fourth) in CSS. | [Open →](https://anything2anything-eight.vercel.app/tools/type-scale) |
| **Font Pairing** | Preview curated heading + body + monospace font pairings live. | [Open →](https://anything2anything-eight.vercel.app/tools/font-pairing) |
| **Font Inspector** | Load local .ttf/.otf/.woff fonts via FontFace API to test glyphs, sizes, and weights. | [Open →](https://anything2anything-eight.vercel.app/tools/font-inspector) |
| **Spacing Calculator** | Generate 4px/8px design system spacing scales and CSS variables. | [Open →](https://anything2anything-eight.vercel.app/tools/spacing-calculator) |
| **Clamp Generator** | Calculate fluid CSS clamp(min, preferred, max) across min and max viewports. | [Open →](https://anything2anything-eight.vercel.app/tools/clamp-generator) |
| **Responsive Font Calculator** | Preview fluid responsive typography scaling across mobile, tablet, and desktop widths. | [Open →](https://anything2anything-eight.vercel.app/tools/responsive-font-calculator) |
| **PX To REM** | Convert pixel values to REM/EM units with customizable root base size. | [Open →](https://anything2anything-eight.vercel.app/tools/px-to-rem) |
| **Viewport Calculator** | Convert pixel measurements to vw/vh units for any screen resolution. | [Open →](https://anything2anything-eight.vercel.app/tools/viewport-calculator) |
| **Grid Calculator** | Calculate exact column widths, gutters, and CSS Grid templates from container width. | [Open →](https://anything2anything-eight.vercel.app/tools/grid-calculator) |
| **Golden Ratio** | Compute 1.618 golden-ratio layout splits, type steps, and dimensions. | [Open →](https://anything2anything-eight.vercel.app/tools/golden-ratio) |

</details>

<details>
<summary><strong>SVG & Backgrounds (4 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **SVG Tools** | Inspect, optimize, resize, preview, and convert SVG markup to PNG locally. | [Open →](https://anything2anything-eight.vercel.app/tools/svg-tools) |
| **SVG Optimizer** | Strip editor metadata, comments, and redundant whitespace from SVGs with byte-savings readout. | [Open →](https://anything2anything-eight.vercel.app/tools/svg-optimizer) |
| **SVG Inspector** | Inspect SVG viewBox, dimensions, path count, colors, and clean preview. | [Open →](https://anything2anything-eight.vercel.app/tools/svg-inspector) |
| **CSS Noise Generator** | Generate inline SVG feTurbulence grain overlays as CSS data URIs. | [Open →](https://anything2anything-eight.vercel.app/tools/css-noise-generator) |

</details>

<details>
<summary><strong>Metadata & Utilities (3 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Color Extractor** *(also in images)* | Extract dominant color palettes from any image using pixel quantization. | [Open →](https://anything2anything-eight.vercel.app/tools/color-extractor) |
| **Image Palette** *(also in images)* | Sample top brand swatches from photos and export HEX, RGB, and CSS variables. | [Open →](https://anything2anything-eight.vercel.app/tools/image-palette) |
| **Placeholder Image** *(also in images)* | Generate custom W×H PNG or SVG placeholder images with labels. | [Open →](https://anything2anything-eight.vercel.app/tools/placeholder-image) |

</details>

<details>
<summary><strong>Mockups, Frames & Icons (8 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Favicon Generator** *(also in images)* | Build 16px–512px PNGs, multi-res .ico, and webmanifest ZIP from one logo. | [Open →](https://anything2anything-eight.vercel.app/tools/favicon-generator) |
| **Text Favicon** *(also in images)* | Design crisp letter, monogram, or emoji favicons and export as PNG & ICO. | [Open →](https://anything2anything-eight.vercel.app/tools/text-favicon) |
| **Sprite Sheet Generator** *(also in images)* | Pack multiple frames into a game-ready sprite sheet PNG plus JSON atlas. | [Open →](https://anything2anything-eight.vercel.app/tools/sprite-sheet-generator) |
| **Background Generator** *(also in images)* | Generate procedural cyber grids, gradients, and dot textures. | [Open →](https://anything2anything-eight.vercel.app/tools/background-generator) |
| **Mesh Gradient Generator** *(also in images)* | Create multi-point fluid mesh gradients and export PNG or CSS. | [Open →](https://anything2anything-eight.vercel.app/tools/mesh-gradient-generator) |
| **Pattern Generator** *(also in images)* | Design repeatable geometric SVG/PNG tile patterns. | [Open →](https://anything2anything-eight.vercel.app/tools/pattern-generator) |
| **Noise Texture Generator** *(also in images)* | Create subtle monochrome or color film-noise PNG textures. | [Open →](https://anything2anything-eight.vercel.app/tools/noise-texture-generator) |
| **CSS Pattern Generator** *(also in images)* | Generate pure CSS repeating-gradient background patterns. | [Open →](https://anything2anything-eight.vercel.app/tools/css-pattern-generator) |

</details>

<details>
<summary><strong>Format Conversion (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **SVG To PNG** *(also in images)* | Rasterize SVG vector graphics to crisp 1×–4× PNG exports. | [Open →](https://anything2anything-eight.vercel.app/tools/svg-to-png) |

</details>

<details>
<summary><strong>Regex, Diff & Formatters (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **CSS Formatter** *(also in developer)* | Format CSS stylesheets with clean rules and properties. | [Open →](https://anything2anything-eight.vercel.app/tools/css-formatter) |

</details>

<details>
<summary><strong>Playgrounds & Code Export (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **CSS Playground** *(also in developer)* | Interactive CSS live preview sandbox with instant element styling. | [Open →](https://anything2anything-eight.vercel.app/tools/css-playground) |
| **Code To Image** *(also in developer)* | Render syntax-styled code inside a Cyber Terminal frame and export crisp PNG. | [Open →](https://anything2anything-eight.vercel.app/tools/code-to-image) |

</details>

<details>
<summary><strong>Case & Cleaning (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Lorem Ipsum** *(also in text)* | Generate customizable paragraphs, sentences, or words of Lorem Ipsum placeholder text. | [Open →](https://anything2anything-eight.vercel.app/tools/lorem-ipsum) |

</details>

<details>
<summary><strong>Randomizers & Screen (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Aspect Ratio** *(also in utilities)* | Simplify W:H ratios (16:9, 21:9) and calculate proportional resize dimensions. | [Open →](https://anything2anything-eight.vercel.app/tools/aspect-ratio) |
| **DPI Calculator** *(also in utilities)* | Calculate screen PPI / print DPI from pixel resolution and physical inches. | [Open →](https://anything2anything-eight.vercel.app/tools/dpi-calculator) |

</details>

</details>

<a id="cat-files"></a>
<details>
<summary><strong>[FIL] Files & CAD — 19 Tools</strong> · ZIP create/extract, magic-byte file inspector, hex viewer, file encryption & DXF CAD viewer.</summary>

> **Explore Live Category:** **[https://anything2anything-eight.vercel.app/files](https://anything2anything-eight.vercel.app/files)**

<details>
<summary><strong>All Included Files & CAD Controls, Options &amp; Export Formats</strong></summary>

- **Files, Forensics & DXF CAD**: Create/extract `.zip` archives, inspect magic bytes & Shannon entropy, view 16-byte hex dumps, find exact SHA-256 duplicates, batch rename to ZIP, encrypt/decrypt files with PBKDF2+AES-256-GCM, and view 2D AutoCAD `.dxf` drawings with pan/zoom/layers and SVG/PNG/PDF export.
- **Engine `files-cad`**: ZIP Creator (`DEFLATE`) & Extractor/Browser (`JSZip`), Magic-Byte File Forensics, Shannon Entropy, MD5/SHA-1/256/512 File Hasher, Paginated 16-byte Hex+ASCII Viewer, Batch Duplicate Finder, Folder Size Breakdown (`webkitdirectory`), Batch Rename ZIP, PBKDF2 + AES-256-GCM File & Text Encryption (`.a2aenc`), 2D ASCII AutoCAD `.dxf` Viewer (Pan/Zoom/Layers/CAD Dark-Light) & Export SVG/PNG/PDF.

</details>

<details>
<summary><strong>Archives & Batch Ops (5 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **ZIP Archive Extractor** | Inspect and extract files from .zip archives locally without uploading. | [Open →](https://anything2anything-eight.vercel.app/tools/zip-extract) |
| **ZIP Archive Creator** | Compress multiple files or folders into a downloadable .zip archive with DEFLATE. | [Open →](https://anything2anything-eight.vercel.app/tools/zip-create) |
| **ZIP File Browser** | Browse folder trees and preview text/images inside ZIP archives before extracting. | [Open →](https://anything2anything-eight.vercel.app/tools/zip-file-browser) |
| **Duplicate Files** | Scan batches of dropped files to find exact byte-for-byte SHA-256 duplicates. | [Open →](https://anything2anything-eight.vercel.app/tools/duplicate-files) |
| **Batch Rename** | Apply prefix, suffix, sequential numbering, case, or regex renames and export as ZIP. | [Open →](https://anything2anything-eight.vercel.app/tools/batch-rename) |

</details>

<details>
<summary><strong>Inspectors & Hashing (7 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **File Hash** | Compute SHA-256, SHA-512, SHA-1, and MD5 checksums of large local files. | [Open →](https://anything2anything-eight.vercel.app/tools/file-hash) |
| **Hex Viewer** | Inspect raw binary files byte-by-byte in paginated 16-byte hex + ASCII rows. | [Open →](https://anything2anything-eight.vercel.app/tools/hex-viewer) |
| **File Inspector** | Detect magic header bytes, MIME type, entropy, SHA-256, and text encoding of any file. | [Open →](https://anything2anything-eight.vercel.app/tools/file-inspector) |
| **File Type Detector** | Identify true file formats from binary magic signatures even if renamed. | [Open →](https://anything2anything-eight.vercel.app/tools/file-type-detector) |
| **File Compare** | Compare two local files by SHA-256 checksum, byte size, and first differing offset. | [Open →](https://anything2anything-eight.vercel.app/tools/file-compare) |
| **File Size Analyzer** | Visualize file weight breakdown by extension and largest items. | [Open →](https://anything2anything-eight.vercel.app/tools/file-size-analyzer) |
| **Folder Inspector** | Select a local directory to audit file counts, extensions, and total bytes. | [Open →](https://anything2anything-eight.vercel.app/tools/folder-inspector) |

</details>

<details>
<summary><strong>Encryption & Security (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Encrypt File** | Encrypt any local file with PBKDF2-SHA256 + AES-256-GCM authenticated encryption. | [Open →](https://anything2anything-eight.vercel.app/tools/encrypt-file) |
| **Decrypt File** | Decrypt .a2aenc AES-256-GCM encrypted files locally using your passphrase. | [Open →](https://anything2anything-eight.vercel.app/tools/decrypt-file) |

</details>

<details>
<summary><strong>CAD & Vector Drawings (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **DXF Viewer** | Open 2D ASCII AutoCAD .dxf drawings locally with pan/zoom, layer toggles, and SVG/PNG/PDF export. | [Open →](https://anything2anything-eight.vercel.app/tools/dxf-viewer) |
| **DXF to PDF** | Convert 2D ASCII .dxf CAD drawings directly into crisp PDF sheets. | [Open →](https://anything2anything-eight.vercel.app/tools/dxf-to-pdf) |

</details>

<details>
<summary><strong>Compress & Optimize (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Batch Images** *(also in images)* | Process dozens of images simultaneously with shared resize, format, and quality presets and ZIP export. | [Open →](https://anything2anything-eight.vercel.app/tools/batch-images) |

</details>

<details>
<summary><strong>Mockups, Frames & Icons (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Contact Sheet** *(also in images)* | Generate multi-column thumbnail contact sheets with filenames from image batches. | [Open →](https://anything2anything-eight.vercel.app/tools/contact-sheet) |

</details>

<details>
<summary><strong>API, URL & Network (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **MIME Lookup** *(also in developer)* | Lookup file extensions and canonical MIME Content-Type headers. | [Open →](https://anything2anything-eight.vercel.app/tools/mime-lookup) |

</details>

</details>

<a id="cat-utilities"></a>
<details>
<summary><strong>[UTL] Utilities — 91 Tools</strong> · QR & barcode studio, scientific calculator, unit/finance/date converters, timers & dice.</summary>

> **Explore Live Category:** **[https://anything2anything-eight.vercel.app/utilities](https://anything2anything-eight.vercel.app/utilities)**

<details>
<summary><strong>All Included Utilities Controls, Options &amp; Export Formats</strong></summary>

- **QR, Barcodes, Math & Timers**: Generate 8 QR payload types & scan QR images (`jsQR`), render Code128/EAN/UPC barcodes, evaluate scientific math expressions, convert units/bases/Roman/English words, compute loans/EMI/compound/BMI, and run Pomodoro/Stopwatch/World Clock/Dice.
- **Engine `utilities-studio`**: QR Code Generator (URL, Wi-Fi, vCard, Email, ECC L/M/Q/H, SVG/PNG), Image QR Scanner (`jsQR`), Code128/EAN-13/EAN-8/UPC-A/Code39 Barcode SVG, Scientific Math Expression Calculator, Length/Weight/Speed/Area/Volume/Bytes/Base/Roman/English Words/Aspect Ratio converters, Loan/EMI/Compound/Rule-of-72/BMI/Percentage/Prime/Quadratic calculators, Pomodoro/Countdown/Stopwatch/World Clock/Date Diff/Age, Polyhedral Dice (`D4–D100`) & Random Picker.
- **Engine `dev-net-code`**: Live `fetch()` HTTP Client (`GET`/`POST`/`PUT`/`PATCH`/`DELETE`), cURL parser & Fetch/HTTPie generator, URL & UTM Builder/Cleaner, IPv4 CIDR Subnet/Splitter/Range-to-CIDR & IPv6 expander, SQL/YAML/XML/HTML/CSS Formatters & Minifiers, Sandboxed HTML/CSS/JS Playground + Code-to-Image PNG, Unix Chmod, Epoch Timestamp, Cron parser, SemVer, Conventional Commit, Branch Slugger, `.gitignore` composer, GitHub URL parser, Live KeyboardEvent Tester, Browser Info, HTTP Status/MIME/Headers/ASCII reference.

</details>

<details>
<summary><strong>QR & Barcodes (7 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **QR Generator** | Generate customizable QR codes for Links, Wi-Fi, vCard, Email, SMS, and Geo with SVG/PNG export. | [Open →](https://anything2anything-eight.vercel.app/tools/qr-generator) |
| **Barcode Generator** | Generate Code 128, EAN-13, EAN-8, UPC-A, and Code 39 barcodes as SVG or PNG. | [Open →](https://anything2anything-eight.vercel.app/tools/barcode-generator) |
| **Wi-Fi QR** | Generate printable Wi-Fi WPA/WEP QR login cards for guests. | [Open →](https://anything2anything-eight.vercel.app/tools/wifi-qr) |
| **QR Scanner** | Decode QR codes locally from dropped images or live webcam feed via jsQR. | [Open →](https://anything2anything-eight.vercel.app/tools/qr-scanner) |
| **vCard QR** | Create scannable vCard contact QR codes with name, phone, email, and company. | [Open →](https://anything2anything-eight.vercel.app/tools/vcard-qr) |
| **EAN Barcode** | Generate retail EAN-13 and EAN-8 barcodes with check-digit validation. | [Open →](https://anything2anything-eight.vercel.app/tools/ean-barcode) |
| **UPC Barcode** | Generate standard 12-digit UPC-A retail barcodes. | [Open →](https://anything2anything-eight.vercel.app/tools/upc-barcode) |

</details>

<details>
<summary><strong>Unit & Number Converters (12 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Unit Converter** | Convert length, weight, temperature, speed, area, volume, data bytes, and energy. | [Open →](https://anything2anything-eight.vercel.app/tools/unit-converter) |
| **Length Converter** | Convert meters, km, miles, feet, inches, yards, and nautical miles. | [Open →](https://anything2anything-eight.vercel.app/tools/length-converter) |
| **Weight Converter** | Convert kg, grams, pounds, ounces, stones, and metric tons. | [Open →](https://anything2anything-eight.vercel.app/tools/weight-converter) |
| **Temperature Converter** | Convert Celsius, Fahrenheit, Kelvin, and Rankine. | [Open →](https://anything2anything-eight.vercel.app/tools/temperature-converter) |
| **Speed Converter** | Convert km/h, mph, m/s, knots, and Mach. | [Open →](https://anything2anything-eight.vercel.app/tools/speed-converter) |
| **Area Converter** | Convert sq meters, sq feet, acres, hectares, and sq miles. | [Open →](https://anything2anything-eight.vercel.app/tools/area-converter) |
| **Volume Converter** | Convert liters, ml, gallons, cups, fluid oz, and cubic meters. | [Open →](https://anything2anything-eight.vercel.app/tools/volume-converter) |
| **Bytes Converter** | Convert bits, bytes, KB/KiB, MB/MiB, GB/GiB, and TB/TiB. | [Open →](https://anything2anything-eight.vercel.app/tools/bytes-converter) |
| **Number Base Converter** | Convert numbers simultaneously across Binary (2), Octal (8), Decimal (10), and Hex (16). | [Open →](https://anything2anything-eight.vercel.app/tools/number-base-converter) |
| **Roman Numerals** | Convert Arabic integers (1–3999) to Roman numerals and back. | [Open →](https://anything2anything-eight.vercel.app/tools/roman-numerals) |
| **Number To Words** | Spell out large numbers in English words cleanly. | [Open →](https://anything2anything-eight.vercel.app/tools/number-to-words) |
| **Amount In Words** | Convert currency amounts into check/invoice-ready words. | [Open →](https://anything2anything-eight.vercel.app/tools/amount-in-words) |

</details>

<details>
<summary><strong>Finance & Math Calculators (39 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Percentage Calculator** | Solve X% of Y, what % X is of Y, and percentage increase/decrease. | [Open →](https://anything2anything-eight.vercel.app/tools/percentage-calculator) |
| **Scientific Calculator Pro** | Multi-mode expression calculator with trig, logarithms, factorials, and history. | [Open →](https://anything2anything-eight.vercel.app/tools/scientific-calculator-pro) |
| **Loan Calculator** | Compute monthly payments, total interest, and full amortization schedule. | [Open →](https://anything2anything-eight.vercel.app/tools/loan-calculator) |
| **Mortgage Calculator** | Estimate home mortgage monthly payment including principal, interest, tax, and insurance. | [Open →](https://anything2anything-eight.vercel.app/tools/mortgage-calculator) |
| **Compound Interest** | Project compound growth with monthly contributions and annual chart breakdown. | [Open →](https://anything2anything-eight.vercel.app/tools/compound-interest) |
| **BMI Calculator** | Calculate Body Mass Index in metric or imperial units with category reference. | [Open →](https://anything2anything-eight.vercel.app/tools/bmi-calculator) |
| **Tip Calculator** | Split restaurant bills with customizable tip percentages and per-person totals. | [Open →](https://anything2anything-eight.vercel.app/tools/tip-calculator) |
| **Discount Calculator** | Calculate sale price and savings after single or stacked discounts. | [Open →](https://anything2anything-eight.vercel.app/tools/discount-calculator) |
| **Percentage Change** | Compute exact % growth or drop between baseline and new values. | [Open →](https://anything2anything-eight.vercel.app/tools/percentage-change) |
| **Ratio Calculator** | Simplify ratios and solve missing proportion values (A:B = C:D). | [Open →](https://anything2anything-eight.vercel.app/tools/ratio-calculator) |
| **CAGR Calculator** | Compute Compound Annual Growth Rate across multi-year returns. | [Open →](https://anything2anything-eight.vercel.app/tools/cagr-calculator) |
| **EMI Calculator** | Calculate Equated Monthly Installments with principal vs interest breakdown. | [Open →](https://anything2anything-eight.vercel.app/tools/emi-calculator) |
| **Simple Interest** | Calculate flat principal × rate × time simple interest. | [Open →](https://anything2anything-eight.vercel.app/tools/simple-interest) |
| **SIP Calculator** | Project systematic monthly investment plan returns over years. | [Open →](https://anything2anything-eight.vercel.app/tools/sip-calculator) |
| **Inflation Calculator** | Estimate future purchasing power and inflation-adjusted value. | [Open →](https://anything2anything-eight.vercel.app/tools/inflation-calculator) |
| **Savings Goal** | Calculate monthly savings required to hit a target financial goal. | [Open →](https://anything2anything-eight.vercel.app/tools/savings-goal) |
| **Rule of 72 Calculator** | Estimate years to double money at a given annual return rate. | [Open →](https://anything2anything-eight.vercel.app/tools/rule-of-72) |
| **Unit Price** | Compare two package sizes by unit cost to spot the better deal. | [Open →](https://anything2anything-eight.vercel.app/tools/unit-price) |
| **VAT Calculator** | Add or extract VAT / GST / sales tax from gross or net amounts. | [Open →](https://anything2anything-eight.vercel.app/tools/vat-calculator) |
| **Split Bill** | Divide shared expenses and tips evenly across friends. | [Open →](https://anything2anything-eight.vercel.app/tools/split-bill) |
| **Salary Calculator** | Convert between hourly, daily, weekly, monthly, and annual compensation. | [Open →](https://anything2anything-eight.vercel.app/tools/salary-calculator) |
| **ROI Calculator** | Compute Return on Investment percentage and annualized ROI. | [Open →](https://anything2anything-eight.vercel.app/tools/roi-calculator) |
| **Freelance Rate Calculator** | Calculate target freelance hourly/day rates from desired income, overhead, and billable weeks. | [Open →](https://anything2anything-eight.vercel.app/tools/freelance-rate-calculator) |
| **Fuel Cost Calculator** | Estimate trip fuel consumption and cost by distance and MPG / L/100km. | [Open →](https://anything2anything-eight.vercel.app/tools/fuel-cost-calculator) |
| **Electricity Cost Calculator** | Calculate daily, monthly, and yearly kWh electricity cost by wattage. | [Open →](https://anything2anything-eight.vercel.app/tools/electricity-cost-calculator) |
| **Scientific Calculator** | Evaluate algebraic, trig, logarithmic, and power math expressions. | [Open →](https://anything2anything-eight.vercel.app/tools/scientific-calculator) |
| **Average Calculator** | Compute arithmetic, geometric, and harmonic means from number lists. | [Open →](https://anything2anything-eight.vercel.app/tools/average-calculator) |
| **Weighted Average** | Compute weighted GPA or score averages from value/weight pairs. | [Open →](https://anything2anything-eight.vercel.app/tools/weighted-average) |
| **Prime Checker** | Test primality and compute full prime factorization of integers. | [Open →](https://anything2anything-eight.vercel.app/tools/prime-checker) |
| **GCD LCM** | Compute Greatest Common Divisor and Least Common Multiple of integers. | [Open →](https://anything2anything-eight.vercel.app/tools/gcd-lcm) |
| **Factorial Calculator** | Compute exact BigInt factorials n! locally. | [Open →](https://anything2anything-eight.vercel.app/tools/factorial-calculator) |
| **Exponent Calculator** | Compute base^exponent powers and nth roots. | [Open →](https://anything2anything-eight.vercel.app/tools/exponent-calculator) |
| **Logarithm Calculator** | Evaluate log2, ln, log10, and arbitrary-base logarithms. | [Open →](https://anything2anything-eight.vercel.app/tools/logarithm-calculator) |
| **Modulo Calculator** | Compute division quotient and Euclidean modulo remainder. | [Open →](https://anything2anything-eight.vercel.app/tools/modulo-calculator) |
| **Quadratic Solver** | Solve ax² + bx + c = 0 including real and complex roots. | [Open →](https://anything2anything-eight.vercel.app/tools/quadratic-solver) |
| **Fraction Calculator** | Add, subtract, multiply, divide, and simplify fractions. | [Open →](https://anything2anything-eight.vercel.app/tools/fraction-calculator) |
| **Proportion Calculator** | Solve proportional scaling problems instantaneously. | [Open →](https://anything2anything-eight.vercel.app/tools/proportion-calculator) |
| **Calorie Calculator** | Estimate BMR and TDEE daily calorie targets by activity level. | [Open →](https://anything2anything-eight.vercel.app/tools/calorie-calculator) |
| **Pace Calculator** | Calculate running/cycling pace per km or mile and race finish splits. | [Open →](https://anything2anything-eight.vercel.app/tools/pace-calculator) |

</details>

<details>
<summary><strong>Date, Time & Timers (16 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Unix Timestamp Tool** | Convert Unix epoch timestamps to human dates and live ticking epoch clock. | [Open →](https://anything2anything-eight.vercel.app/tools/unix-timestamp-tool) |
| **Age Calculator** | Calculate exact age in years, months, days, total hours, and next birthday countdown. | [Open →](https://anything2anything-eight.vercel.app/tools/age-calculator) |
| **Timezone Converter** | Compare meeting times across IANA timezones worldwide using Intl.DateTimeFormat. | [Open →](https://anything2anything-eight.vercel.app/tools/timezone-converter) |
| **World Clock** | Live digital clock grid across major global developer & business hubs. | [Open →](https://anything2anything-eight.vercel.app/tools/world-clock) |
| **Countdown Timer** | Target date/duration countdown with Web Audio alert tone. | [Open →](https://anything2anything-eight.vercel.app/tools/countdown-timer) |
| **Pomodoro Timer** | 25/5 focus & break interval timer with session counter and chime. | [Open →](https://anything2anything-eight.vercel.app/tools/pomodoro-timer) |
| **Date Difference** | Calculate exact calendar days, weeks, weekdays, and months between two dates. | [Open →](https://anything2anything-eight.vercel.app/tools/date-difference) |
| **Time Calculator** | Add and subtract HH:MM:SS durations cleanly. | [Open →](https://anything2anything-eight.vercel.app/tools/time-calculator) |
| **Duration Calculator** | Compute elapsed duration between start and end timestamps. | [Open →](https://anything2anything-eight.vercel.app/tools/duration-calculator) |
| **Working Days** | Count business weekdays (Mon–Fri) between any two dates. | [Open →](https://anything2anything-eight.vercel.app/tools/working-days) |
| **Add Days** | Add or subtract days, weeks, months, or business days from a date. | [Open →](https://anything2anything-eight.vercel.app/tools/add-days) |
| **Week Number** | Find ISO-8601 week number and day-of-year for any date. | [Open →](https://anything2anything-eight.vercel.app/tools/week-number) |
| **ISO-8601 Date Formatter** | Format dates into ISO-8601, RFC 2822, SQL datetime, and Unix formats. | [Open →](https://anything2anything-eight.vercel.app/tools/iso-8601-formatter) |
| **Relative Time** | Convert timestamps into human relative strings ("3 days ago"). | [Open →](https://anything2anything-eight.vercel.app/tools/relative-time) |
| **Stopwatch** | High-precision stopwatch with split lap recording. | [Open →](https://anything2anything-eight.vercel.app/tools/stopwatch) |
| **Timer** | Multi-preset countdown timer with audible Web Audio alarm. | [Open →](https://anything2anything-eight.vercel.app/tools/timer) |

</details>

<details>
<summary><strong>Randomizers & Screen (8 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Aspect Ratio** | Simplify W:H ratios (16:9, 21:9) and calculate proportional resize dimensions. | [Open →](https://anything2anything-eight.vercel.app/tools/aspect-ratio) |
| **Random Number** | Cryptographically random integer & decimal generator with unique draw mode. | [Open →](https://anything2anything-eight.vercel.app/tools/random-number) |
| **Random Picker** | Randomly pick winners from any list of names or items. | [Open →](https://anything2anything-eight.vercel.app/tools/random-picker) |
| **Random Color** | Generate random curated HEX/RGB/HSL colors with copyable swatches. | [Open →](https://anything2anything-eight.vercel.app/tools/random-color) |
| **Random Name** | Generate random realistic names and usernames locally. | [Open →](https://anything2anything-eight.vercel.app/tools/random-name) |
| **Dice Roller** | Roll D4, D6, D8, D10, D12, D20, and D100 polyhedral dice with history. | [Open →](https://anything2anything-eight.vercel.app/tools/dice-roller) |
| **DPI Calculator** | Calculate screen PPI / print DPI from pixel resolution and physical inches. | [Open →](https://anything2anything-eight.vercel.app/tools/dpi-calculator) |
| **Resolution Calculator** | Compute total megapixels, aspect ratio, and print sizes from W×H pixels. | [Open →](https://anything2anything-eight.vercel.app/tools/resolution-calculator) |

</details>

<details>
<summary><strong>Statistics & Mock Data (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Statistics Calculator** *(also in data)* | Compute mean, median, mode, quartiles, variance, standard deviation, and histogram. | [Open →](https://anything2anything-eight.vercel.app/tools/statistics-calculator) |

</details>

<details>
<summary><strong>Git, SemVer & CLI (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Timestamp Converter** *(also in developer)* | Convert Unix seconds/milliseconds to ISO-8601, UTC, local time, and relative offsets. | [Open →](https://anything2anything-eight.vercel.app/tools/timestamp-converter) |

</details>

<details>
<summary><strong>Typography & Responsive (4 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **PX To REM** *(also in design)* | Convert pixel values to REM/EM units with customizable root base size. | [Open →](https://anything2anything-eight.vercel.app/tools/px-to-rem) |
| **Viewport Calculator** *(also in design)* | Convert pixel measurements to vw/vh units for any screen resolution. | [Open →](https://anything2anything-eight.vercel.app/tools/viewport-calculator) |
| **Grid Calculator** *(also in design)* | Calculate exact column widths, gutters, and CSS Grid templates from container width. | [Open →](https://anything2anything-eight.vercel.app/tools/grid-calculator) |
| **Golden Ratio** *(also in design)* | Compute 1.618 golden-ratio layout splits, type steps, and dimensions. | [Open →](https://anything2anything-eight.vercel.app/tools/golden-ratio) |

</details>

<details>
<summary><strong>Synthesizers & Generators (3 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Tone Generator** *(also in media)* | Generate precision Sine, Square, Sawtooth, and Triangle Web Audio frequencies. | [Open →](https://anything2anything-eight.vercel.app/tools/tone-generator) |
| **Noise Generator** *(also in media)* | Play smooth White, Pink, or Brown ambient noise generated in real time. | [Open →](https://anything2anything-eight.vercel.app/tools/noise-generator) |
| **Metronome** *(also in media)* | Sample-accurate Web Audio metronome with BPM slider, time signature & tap tempo. | [Open →](https://anything2anything-eight.vercel.app/tools/metronome) |

</details>

</details>

<a id="cat-business"></a>
<details>
<summary><strong>[BIZ] Business — 32 Tools</strong> · Invoices, receipts, quotes, purchase orders, profit margins, ROI, ROAS & tax calculators.</summary>

> **Explore Live Category:** **[https://anything2anything-eight.vercel.app/business](https://anything2anything-eight.vercel.app/business)**

<details>
<summary><strong>All Included Business Controls, Options &amp; Export Formats</strong></summary>

- **Documents & Calculators**: Build watermark-free multi-page PDF Invoices, Receipts, Quotes, POs, and Packing Slips across 16 currencies with `localStorage` autosave, plus Profit Margin, ROAS, CTR, CPM, and CPC calculators.
- **Engine `business-social`**: Watermark-free multi-page PDF Invoices, Receipts, Quotes, POs, Proforma, Expense Reports, Packing Slips & Credit Notes (16 currencies, tax/discount/shipping, hide-prices toggle, `localStorage` autosave, Print & PDF); Profit Margin/Markup/ROAS/CTR/CPC/CPM calculators; Social Image/OG/YouTube/IG/X/LinkedIn/Avatar Maker; Character Limits Counter & `1/N` Thread Splitter.

</details>

<details>
<summary><strong>Documents & PDFs (9 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Invoice Generator** | Create watermark-free multi-page PDF invoices with 16 currencies, tax, shipping & autosave. | [Open →](https://anything2anything-eight.vercel.app/tools/invoice-generator) |
| **Receipt Generator** | Generate clean payment receipt PDFs with itemized lines and paid badge. | [Open →](https://anything2anything-eight.vercel.app/tools/receipt-generator) |
| **Quote Generator** | Build client price quotes and proposals with instant PDF export. | [Open →](https://anything2anything-eight.vercel.app/tools/quote-generator) |
| **Purchase Order** | Generate structured Purchase Order PDFs for vendor procurement. | [Open →](https://anything2anything-eight.vercel.app/tools/purchase-order) |
| **Proforma Invoice** | Issue proforma invoices for customs or advance client deposits. | [Open →](https://anything2anything-eight.vercel.app/tools/proforma-invoice) |
| **Bill Generator** | Create clean printable service bills and itemized statements. | [Open →](https://anything2anything-eight.vercel.app/tools/bill-generator) |
| **Expense Report** | Compile itemized business expense reports and export clean PDFs. | [Open →](https://anything2anything-eight.vercel.app/tools/expense-report) |
| **Packing Slip** | Generate warehouse packing slips with prices hidden and quantity columns. | [Open →](https://anything2anything-eight.vercel.app/tools/packing-slip) |
| **Credit Note** | Issue formal credit note PDFs for refunds or billing adjustments. | [Open →](https://anything2anything-eight.vercel.app/tools/credit-note) |

</details>

<details>
<summary><strong>Pricing & Margin (4 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Profit Margin** | Calculate gross margin %, markup %, and net profit per unit. | [Open →](https://anything2anything-eight.vercel.app/tools/profit-margin) |
| **Break Even Calculator** | Find exact break-even unit volume and revenue from fixed/variable costs. | [Open →](https://anything2anything-eight.vercel.app/tools/break-even-calculator) |
| **Markup Calculator** | Convert between cost, selling price, markup %, and gross margin %. | [Open →](https://anything2anything-eight.vercel.app/tools/markup-calculator) |
| **Revenue Calculator** | Project MRR, ARR, and unit revenue across pricing tiers. | [Open →](https://anything2anything-eight.vercel.app/tools/revenue-calculator) |

</details>

<details>
<summary><strong>Marketing & Funnel (5 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **ROAS Calculator** | Calculate Return on Ad Spend and break-even ROAS targets. | [Open →](https://anything2anything-eight.vercel.app/tools/roas-calculator) |
| **Conversion Rate** | Calculate funnel conversion percentage and visitor-to-customer lift. | [Open →](https://anything2anything-eight.vercel.app/tools/conversion-rate) |
| **CTR Calculator** | Compute ad Click-Through Rate from impressions and clicks. | [Open →](https://anything2anything-eight.vercel.app/tools/ctr-calculator) |
| **CPM Calculator** | Calculate Cost Per Mille (1,000 impressions) for ad campaigns. | [Open →](https://anything2anything-eight.vercel.app/tools/cpm-calculator) |
| **CPC Calculator** | Calculate Cost Per Click and effective budget reach. | [Open →](https://anything2anything-eight.vercel.app/tools/cpc-calculator) |

</details>

<details>
<summary><strong>Payroll & Billing (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Commission Calculator** | Calculate sales rep commissions and tiered bonus payouts. | [Open →](https://anything2anything-eight.vercel.app/tools/commission-calculator) |
| **Invoice Hours** | Tally timesheet hours across days and calculate billable invoice totals. | [Open →](https://anything2anything-eight.vercel.app/tools/invoice-hours) |

</details>

<details>
<summary><strong>Background & Cutout (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Signature Extractor** *(also in images)* | Extract crisp handwritten signatures from paper photos onto transparent PNGs. | [Open →](https://anything2anything-eight.vercel.app/tools/signature-extractor) |

</details>

<details>
<summary><strong>API, URL & Network (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **UTM Builder** *(also in developer)* | Build campaign-tagged URLs with utm_source, medium, campaign, term, and content. | [Open →](https://anything2anything-eight.vercel.app/tools/utm-builder) |

</details>

<details>
<summary><strong>QR & Barcodes (3 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **QR Generator** *(also in utilities)* | Generate customizable QR codes for Links, Wi-Fi, vCard, Email, SMS, and Geo with SVG/PNG export. | [Open →](https://anything2anything-eight.vercel.app/tools/qr-generator) |
| **Barcode Generator** *(also in utilities)* | Generate Code 128, EAN-13, EAN-8, UPC-A, and Code 39 barcodes as SVG or PNG. | [Open →](https://anything2anything-eight.vercel.app/tools/barcode-generator) |
| **vCard QR** *(also in utilities)* | Create scannable vCard contact QR codes with name, phone, email, and company. | [Open →](https://anything2anything-eight.vercel.app/tools/vcard-qr) |

</details>

<details>
<summary><strong>Finance & Math Calculators (6 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Mortgage Calculator** *(also in utilities)* | Estimate home mortgage monthly payment including principal, interest, tax, and insurance. | [Open →](https://anything2anything-eight.vercel.app/tools/mortgage-calculator) |
| **Simple Interest** *(also in utilities)* | Calculate flat principal × rate × time simple interest. | [Open →](https://anything2anything-eight.vercel.app/tools/simple-interest) |
| **VAT Calculator** *(also in utilities)* | Add or extract VAT / GST / sales tax from gross or net amounts. | [Open →](https://anything2anything-eight.vercel.app/tools/vat-calculator) |
| **Salary Calculator** *(also in utilities)* | Convert between hourly, daily, weekly, monthly, and annual compensation. | [Open →](https://anything2anything-eight.vercel.app/tools/salary-calculator) |
| **ROI Calculator** *(also in utilities)* | Compute Return on Investment percentage and annualized ROI. | [Open →](https://anything2anything-eight.vercel.app/tools/roi-calculator) |
| **Freelance Rate Calculator** *(also in utilities)* | Calculate target freelance hourly/day rates from desired income, overhead, and billable weeks. | [Open →](https://anything2anything-eight.vercel.app/tools/freelance-rate-calculator) |

</details>

<details>
<summary><strong>Unit & Number Converters (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Amount In Words** *(also in utilities)* | Convert currency amounts into check/invoice-ready words. | [Open →](https://anything2anything-eight.vercel.app/tools/amount-in-words) |

</details>

</details>

<a id="cat-social"></a>
<details>
<summary><strong>[SOC] Social — 32 Tools</strong> · OG cards, YouTube thumbnails, IG/X/LinkedIn resizers, thread splitters & caption tools.</summary>

> **Explore Live Category:** **[https://anything2anything-eight.vercel.app/social](https://anything2anything-eight.vercel.app/social)**

<details>
<summary><strong>All Included Social Controls, Options &amp; Export Formats</strong></summary>

- **Social Graphics & Copy**: Generate Open Graph (`1200×630`), Instagram, X, LinkedIn, YouTube, and round avatar graphics, track multi-platform character limits, and auto-split long posts into `1/N` threads.
- **Engine `business-social`**: Watermark-free multi-page PDF Invoices, Receipts, Quotes, POs, Proforma, Expense Reports, Packing Slips & Credit Notes (16 currencies, tax/discount/shipping, hide-prices toggle, `localStorage` autosave, Print & PDF); Profit Margin/Markup/ROAS/CTR/CPC/CPM calculators; Social Image/OG/YouTube/IG/X/LinkedIn/Avatar Maker; Character Limits Counter & `1/N` Thread Splitter.

</details>

<details>
<summary><strong>Image & Banner Makers (12 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Social Image Maker** | Design Open Graph, Instagram, X, LinkedIn, and YouTube banners locally with PNG/JPG export. | [Open →](https://anything2anything-eight.vercel.app/tools/social-image-maker) |
| **OG Image Maker** | Create crisp 1200×630 Open Graph link preview cards with custom headlines. | [Open →](https://anything2anything-eight.vercel.app/tools/og-image-maker) |
| **YouTube Thumbnail Image** | Craft 1280×720 YouTube video thumbnails with bold overlays and frames. | [Open →](https://anything2anything-eight.vercel.app/tools/youtube-thumbnail-image) |
| **Social Image Resizer** | Reframe and export one graphic across 13+ social platform aspect presets. | [Open →](https://anything2anything-eight.vercel.app/tools/social-image-resizer) |
| **Instagram Post Image** | Design 1080×1080 or 1080×1350 Instagram feed graphics locally. | [Open →](https://anything2anything-eight.vercel.app/tools/instagram-post-image) |
| **Instagram Story Image** | Create 1080×1920 vertical Instagram & Reels story frames. | [Open →](https://anything2anything-eight.vercel.app/tools/instagram-story-image) |
| **X Post Image** | Format crisp 1600×900 X / Twitter timeline post graphics. | [Open →](https://anything2anything-eight.vercel.app/tools/x-post-image) |
| **X Header Image** | Design 1500×500 X / Twitter profile banner graphics. | [Open →](https://anything2anything-eight.vercel.app/tools/x-header-image) |
| **LinkedIn Post Image** | Build 1200×627 LinkedIn share cards. | [Open →](https://anything2anything-eight.vercel.app/tools/linkedin-post-image) |
| **LinkedIn Banner Image** | Design 1584×396 LinkedIn profile cover banners. | [Open →](https://anything2anything-eight.vercel.app/tools/linkedin-banner-image) |
| **YouTube Banner Image** | Create 2560×1440 YouTube channel art with safe-zone preview. | [Open →](https://anything2anything-eight.vercel.app/tools/youtube-banner-image) |
| **Profile Picture Maker** | Design 800×800 circular-cropped social profile avatars with colored rings. | [Open →](https://anything2anything-eight.vercel.app/tools/profile-picture-maker) |

</details>

<details>
<summary><strong>Copy, Threads & Counters (4 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Social Character Counter** | Track copy against X (280), Threads (500), Bluesky (300), Instagram (2200), and LinkedIn (3000) limits. | [Open →](https://anything2anything-eight.vercel.app/tools/social-character-counter) |
| **Thread Splitter** | Split long-form writing automatically into numbered 1/N thread posts. | [Open →](https://anything2anything-eight.vercel.app/tools/thread-splitter) |
| **Caption Formatter** | Format social captions with clean spacing, bullet lists, and CTA blocks. | [Open →](https://anything2anything-eight.vercel.app/tools/caption-formatter) |
| **Line Break Formatter** | Preserve blank line breaks reliably for Instagram and LinkedIn captions. | [Open →](https://anything2anything-eight.vercel.app/tools/line-break-formatter) |

</details>

<details>
<summary><strong>Text Styles & Links (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Hashtag Formatter** | Deduplicate, sort, lowercase, and group hashtags into copy-ready blocks. | [Open →](https://anything2anything-eight.vercel.app/tools/hashtag-formatter) |

</details>

<details>
<summary><strong>Photo Editing & Filters (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Add Caption** *(also in images)* | Place clean styled caption bars or overlays onto images. | [Open →](https://anything2anything-eight.vercel.app/tools/add-caption) |

</details>

<details>
<summary><strong>API, URL & Network (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **URL Cleaner** *(also in developer)* | Strip utm_*, fbclid, gclid, igshid, and affiliate tracking parameters. | [Open →](https://anything2anything-eight.vercel.app/tools/url-cleaner) |
| **UTM Builder** *(also in developer)* | Build campaign-tagged URLs with utm_source, medium, campaign, term, and content. | [Open →](https://anything2anything-eight.vercel.app/tools/utm-builder) |

</details>

<details>
<summary><strong>Playgrounds & Code Export (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Code To Image** *(also in developer)* | Render syntax-styled code inside a Cyber Terminal frame and export crisp PNG. | [Open →](https://anything2anything-eight.vercel.app/tools/code-to-image) |

</details>

<details>
<summary><strong>Line & Extract Ops (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Extract Hashtags** *(also in text)* | Pull all #hashtags from social captions or posts. | [Open →](https://anything2anything-eight.vercel.app/tools/extract-hashtags) |
| **Extract Mentions** *(also in text)* | Extract all @mentions cleanly into a deduplicated list. | [Open →](https://anything2anything-eight.vercel.app/tools/extract-mentions) |

</details>

<details>
<summary><strong>Fancy Unicode & Social (8 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Fancy Text Generator** *(also in text)* | Convert plain text into Unicode Bold, Italic, Script, Bubble, and Small Caps. | [Open →](https://anything2anything-eight.vercel.app/tools/fancy-text-generator) |
| **Bold Text Generator** *(also in text)* | Generate Unicode mathematical bold characters for social bios and posts. | [Open →](https://anything2anything-eight.vercel.app/tools/bold-text-generator) |
| **Italic Text Generator** *(also in text)* | Generate Unicode mathematical italic characters. | [Open →](https://anything2anything-eight.vercel.app/tools/italic-text-generator) |
| **Cursive Text Generator** *(also in text)* | Convert text into flowing Unicode mathematical script characters. | [Open →](https://anything2anything-eight.vercel.app/tools/cursive-text-generator) |
| **Strikethrough Text** *(also in text)* | Apply Unicode combining strikethrough overlays to plain text. | [Open →](https://anything2anything-eight.vercel.app/tools/strikethrough-text) |
| **Upside Down Text** *(also in text)* | Flip text upside-down and reverse characters using Unicode glyphs. | [Open →](https://anything2anything-eight.vercel.app/tools/upside-down-text) |
| **Small Caps Text** *(also in text)* | Convert lowercase letters to crisp Unicode small-cap glyphs. | [Open →](https://anything2anything-eight.vercel.app/tools/small-caps-text) |
| **Bubble Text** *(also in text)* | Wrap characters inside Unicode enclosed circle glyphs. | [Open →](https://anything2anything-eight.vercel.app/tools/bubble-text) |

</details>

<details>
<summary><strong>QR & Barcodes (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **QR Generator** *(also in utilities)* | Generate customizable QR codes for Links, Wi-Fi, vCard, Email, SMS, and Geo with SVG/PNG export. | [Open →](https://anything2anything-eight.vercel.app/tools/qr-generator) |

</details>

</details>

<a id="cat-security"></a>
<details>
<summary><strong>[SEC] Security — 36 Tools</strong> · Crypto passwords, passphrases, TOTP 2FA, SSH/RSA keypairs, AES encryption & redaction.</summary>

> **Explore Live Category:** **[https://anything2anything-eight.vercel.app/security](https://anything2anything-eight.vercel.app/security)**

<details>
<summary><strong>All Included Security Controls, Options &amp; Export Formats</strong></summary>

- **Zero-Knowledge Secrets & Keys**: Generate CSPRNG passwords/passphrases/PINs, live 30-second RFC 6238 TOTP 2FA codes, and WebCrypto ECDSA P-256 / RSA-2048 PEM key pairs locally.
- **Engine `security-media`**: CSPRNG Passwords, Passphrases, PINs, Hex & Base64 secrets (`crypto.getRandomValues`), Live RFC 6238 TOTP 2FA Authenticator, SubtleCrypto ECDSA P-256 & RSA-2048 PEM Keypair generator; Web Audio Waveform Trimmer, Gain/Speed/Normalize/Reverse/Mono/Fade DSP & PCM `.WAV` Export, Tone/Metronome/White Noise/DTMF Keypad Synth; Screen, Voice & Webcam WebM Recorders (`MediaRecorder`); Video Inspector, Frame Capture, Thumbnail Storyboard & Video-to-GIF (`gifenc`).
- **Engine `files-cad`**: ZIP Creator (`DEFLATE`) & Extractor/Browser (`JSZip`), Magic-Byte File Forensics, Shannon Entropy, MD5/SHA-1/256/512 File Hasher, Paginated 16-byte Hex+ASCII Viewer, Batch Duplicate Finder, Folder Size Breakdown (`webkitdirectory`), Batch Rename ZIP, PBKDF2 + AES-256-GCM File & Text Encryption (`.a2aenc`), 2D ASCII AutoCAD `.dxf` Viewer (Pan/Zoom/Layers/CAD Dark-Light) & Export SVG/PNG/PDF.
- **Engine `image-suite`**: Device/Browser/OS Mockups, Vertical/Horizontal Stitch & Contact Sheet, Grid Tile Slicer (`.zip`), Before/After Split Compare Slider, Animated GIF Maker (`gifenc`) & GIF Frame Extractor (`omggif`), Multi-res `.ico` + Favicon/App Icon `.zip`, Sprite Sheet + JSON Atlas, Placeholder/Background/Mesh/Dots/Noise PNGs, Base64 Data URI, ASCII Art, Color Quantizer, JPEG/PNG Metadata Viewer & Stripper, SVG→PNG, Webcam Photo.
- **Engine `dev-crypto`**: JWT Decode/Expiry/HS256 Verify & Sign, MD5/CRC32/SHA-1/SHA-256/SHA-384/SHA-512/HMAC-SHA256 hashes, Base64/URL/HTML Entities/Hex/8-bit Binary/ASCII/Octal/Base32/ROT13/Caesar/Morse (+ audio playback), Grapheme & UTF-8 Byte Unicode Inspector, Bulk UUID v4/v7 & NanoID generators.

</details>

<details>
<summary><strong>Passwords, Keys & 2FA (11 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Password Generator** | Generate CSPRNG passwords with entropy bits, crack-time estimate, and look-alike exclusion. | [Open →](https://anything2anything-eight.vercel.app/tools/password-generator) |
| **Passphrase Generator** | Generate memorable multi-word Diceware-style passphrases via crypto.getRandomValues(). | [Open →](https://anything2anything-eight.vercel.app/tools/passphrase-generator) |
| **TOTP Generator** | Compute RFC 6238 6/8-digit 2FA authenticator codes live from Base32 secrets. | [Open →](https://anything2anything-eight.vercel.app/tools/totp-generator) |
| **SSH Key Generator** | Generate SSH Ed25519 / RSA key pairs locally in OpenSSH + PKCS#8 PEM format. | [Open →](https://anything2anything-eight.vercel.app/tools/ssh-key-generator) |
| **RSA Key Generator** | Generate 2048/4096-bit RSA public/private PEM keys via SubtleCrypto. | [Open →](https://anything2anything-eight.vercel.app/tools/rsa-key-generator) |
| **Key Pair Generator** | Generate ECDSA P-256/P-384, RSA, or Ed25519 asymmetric key pairs locally. | [Open →](https://anything2anything-eight.vercel.app/tools/key-pair-generator) |
| **Secret Generator** | Generate high-entropy API keys, JWT secrets, and encryption tokens. | [Open →](https://anything2anything-eight.vercel.app/tools/secret-generator) |
| **Random String** | Generate cryptographically random alphanumeric/custom-charset strings. | [Open →](https://anything2anything-eight.vercel.app/tools/random-string) |
| **Random Hex** | Generate random cryptographic hexadecimal keys and salts. | [Open →](https://anything2anything-eight.vercel.app/tools/random-hex) |
| **Random Base64** | Generate URL-safe or standard Base64 secrets from Web Crypto entropy. | [Open →](https://anything2anything-eight.vercel.app/tools/random-base64) |
| **PIN Generator** | Generate CSPRNG 4–12 digit numeric PINs in bulk. | [Open →](https://anything2anything-eight.vercel.app/tools/pin-generator) |

</details>

<details>
<summary><strong>Encryption & Hashing (3 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Encrypt Text** | Encrypt sensitive notes locally with PBKDF2 + AES-256-GCM authenticated encryption. | [Open →](https://anything2anything-eight.vercel.app/tools/encrypt-text) |
| **Decrypt Text** | Decrypt AES-256-GCM encrypted text payloads strictly in RAM. | [Open →](https://anything2anything-eight.vercel.app/tools/decrypt-text) |
| **JWT Inspect** | Inspect JWT algorithms, claims, and expiration timestamps offline. | [Open →](https://anything2anything-eight.vercel.app/tools/jwt-inspect) |

</details>

<details>
<summary><strong>Privacy & Redaction (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **EXIF Remover** | Remove hidden GPS and camera metadata from photos before sharing. | [Open →](https://anything2anything-eight.vercel.app/tools/exif-remover) |
| **EXIF Viewer** | Inspect camera model, lens, timestamps, and GPS tags embedded in images. | [Open →](https://anything2anything-eight.vercel.app/tools/exif-viewer) |

</details>

<details>
<summary><strong>Metadata & Utilities (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Image Metadata** *(also in images)* | Inspect binary EXIF camera data, dimensions, color depth, and embedded tags. | [Open →](https://anything2anything-eight.vercel.app/tools/image-metadata) |
| **Remove Metadata** *(also in images)* | Strip EXIF, camera serials, and GPS location tags cleanly from photos. | [Open →](https://anything2anything-eight.vercel.app/tools/remove-metadata) |

</details>

<details>
<summary><strong>Photo Editing & Filters (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Image Redact** *(also in images)* | Draw irreversible solid redaction boxes over sensitive names, faces, or secrets. | [Open →](https://anything2anything-eight.vercel.app/tools/image-redact) |

</details>

<details>
<summary><strong>Redact, Flatten & Layout (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **PDF Redact** *(also in pdf)* | Draw solid black redaction boxes and burn them into irreversible raster PDF pages. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-redact) |

</details>

<details>
<summary><strong>Inspect & Compress (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **PDF Remove Metadata** *(also in pdf)* | Scrub Author, Creator, Producer, and XMP fields from PDF documents. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-remove-metadata) |

</details>

<details>
<summary><strong>Security & Office Guides (4 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **PDF Unlock** *(also in pdf)* | Decrypt .a2aenc PDF containers or inspect pdf-lib browser encryption limits. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-unlock) |
| **PDF Protect** *(also in pdf)* | Transparent pdf-lib AES notice plus local AES-256-GCM encrypted file container wrap. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-protect) |
| **PDF Change Password** *(also in pdf)* | Local AES container re-keying and browser PDF encryption guide. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-change-password) |
| **PDF Restrict** *(also in pdf)* | PDF permissions notice, rasterize-to-prevent-copy flattening, and local AES wrap. | [Open →](https://anything2anything-eight.vercel.app/tools/pdf-restrict) |

</details>

<details>
<summary><strong>Encoders, Crypto & IDs (5 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **JWT Decoder** *(also in developer)* | Decode JWT header, claims, timestamps, and verify HMAC signatures locally. | [Open →](https://anything2anything-eight.vercel.app/tools/jwt-decoder) |
| **Base64 Encoder & Decoder** *(also in developer)* | UTF-8 safe Base64 and URL-safe Base64 encoding and decoding. | [Open →](https://anything2anything-eight.vercel.app/tools/base64-encode-decode) |
| **UUID Generator** *(also in developer)* | Bulk generate cryptographically random UUID v4 and time-ordered UUID v7 identifiers. | [Open →](https://anything2anything-eight.vercel.app/tools/uuid-generator) |
| **Hash Generator** *(also in developer)* | Compute SHA-256, SHA-512, SHA-1, MD5, CRC32, and HMAC digests via Web Crypto. | [Open →](https://anything2anything-eight.vercel.app/tools/hash-generator) |
| **JWT Generator** *(also in developer)* | Sign real HS256/HS384/HS512 JSON Web Tokens locally using Web Crypto. | [Open →](https://anything2anything-eight.vercel.app/tools/jwt-generator) |

</details>

<details>
<summary><strong>API, URL & Network (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **URL Cleaner** *(also in developer)* | Strip utm_*, fbclid, gclid, igshid, and affiliate tracking parameters. | [Open →](https://anything2anything-eight.vercel.app/tools/url-cleaner) |

</details>

<details>
<summary><strong>Fancy Unicode & Social (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Text Redactor** *(also in text)* | Automatically mask emails, phones, IPs, cards, SSNs, or custom patterns locally. | [Open →](https://anything2anything-eight.vercel.app/tools/text-redactor) |

</details>

<details>
<summary><strong>Encryption & Security (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Encrypt File** *(also in files)* | Encrypt any local file with PBKDF2-SHA256 + AES-256-GCM authenticated encryption. | [Open →](https://anything2anything-eight.vercel.app/tools/encrypt-file) |
| **Decrypt File** *(also in files)* | Decrypt .a2aenc AES-256-GCM encrypted files locally using your passphrase. | [Open →](https://anything2anything-eight.vercel.app/tools/decrypt-file) |

</details>

<details>
<summary><strong>Inspectors & Hashing (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **File Hash** *(also in files)* | Compute SHA-256, SHA-512, SHA-1, and MD5 checksums of large local files. | [Open →](https://anything2anything-eight.vercel.app/tools/file-hash) |
| **File Inspector** *(also in files)* | Detect magic header bytes, MIME type, entropy, SHA-256, and text encoding of any file. | [Open →](https://anything2anything-eight.vercel.app/tools/file-inspector) |

</details>

</details>

<a id="cat-media"></a>
<details>
<summary><strong>[MED] Media — 40 Tools</strong> · Screen/mic/webcam recorders, audio DSP & WAV export, waveform, spectrogram & video to GIF.</summary>

> **Explore Live Category:** **[https://anything2anything-eight.vercel.app/media](https://anything2anything-eight.vercel.app/media)**

<details>
<summary><strong>All Included Media Controls, Options &amp; Export Formats</strong></summary>

- **Audio DSP, Recorders & Video**: Trim/normalize/reverse/fade/downmix audio and export PCM `.wav`, play precision tones/metronome/noise/DTMF tones, record screen/voice/webcam to `.webm`, capture video frames/storyboards, and export animated GIFs.
- **Engine `security-media`**: CSPRNG Passwords, Passphrases, PINs, Hex & Base64 secrets (`crypto.getRandomValues`), Live RFC 6238 TOTP 2FA Authenticator, SubtleCrypto ECDSA P-256 & RSA-2048 PEM Keypair generator; Web Audio Waveform Trimmer, Gain/Speed/Normalize/Reverse/Mono/Fade DSP & PCM `.WAV` Export, Tone/Metronome/White Noise/DTMF Keypad Synth; Screen, Voice & Webcam WebM Recorders (`MediaRecorder`); Video Inspector, Frame Capture, Thumbnail Storyboard & Video-to-GIF (`gifenc`).

</details>

<details>
<summary><strong>Audio DSP & Waveform (15 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Audio Trimmer** | Trim, inspect waveform, apply DSP effects, and export lossless PCM .WAV locally. | [Open →](https://anything2anything-eight.vercel.app/tools/audio-trimmer) |
| **Audio Converter** | Decode MP3, OGG, FLAC, M4A, or WebM audio locally and export PCM WAV. | [Open →](https://anything2anything-eight.vercel.app/tools/audio-converter) |
| **Audio Speed** | Change audio playback rate (0.5×–2.0×) and export processed WAV. | [Open →](https://anything2anything-eight.vercel.app/tools/audio-speed) |
| **Audio Waveform** | Render high-resolution zoomable audio waveform PNGs from any sound file. | [Open →](https://anything2anything-eight.vercel.app/tools/audio-waveform) |
| **Audio Inspector** | Inspect sample rate, channels, duration, peak dB, and RMS amplitude. | [Open →](https://anything2anything-eight.vercel.app/tools/audio-inspector) |
| **Audio Joiner** | Concatenate multiple audio files sequentially and export a single WAV. | [Open →](https://anything2anything-eight.vercel.app/tools/audio-joiner) |
| **Audio Volume** | Boost or attenuate audio gain (-24 dB to +18 dB) and export WAV. | [Open →](https://anything2anything-eight.vercel.app/tools/audio-volume) |
| **Audio Fade** | Apply smooth fade-in and fade-out envelopes to audio tracks. | [Open →](https://anything2anything-eight.vercel.app/tools/audio-fade) |
| **Normalize Audio** | Peak-normalize audio cleanly to 0 dBFS / -1 dBFS without clipping. | [Open →](https://anything2anything-eight.vercel.app/tools/normalize-audio) |
| **Reverse Audio** | Reverse decoded audio samples backwards and export WAV. | [Open →](https://anything2anything-eight.vercel.app/tools/reverse-audio) |
| **Audio Pitch** | Shift pitch via playback resampling and export processed WAV. | [Open →](https://anything2anything-eight.vercel.app/tools/audio-pitch) |
| **Audio Tempo** | Adjust audio playback tempo interactively. | [Open →](https://anything2anything-eight.vercel.app/tools/audio-tempo) |
| **Stereo To Mono** | Downmix stereo/multi-channel audio cleanly into single-channel mono WAV. | [Open →](https://anything2anything-eight.vercel.app/tools/stereo-to-mono) |
| **Remove Silence** | Trim silent sections below a configurable dB threshold from voice recordings. | [Open →](https://anything2anything-eight.vercel.app/tools/remove-silence) |
| **Audio Spectrogram** | Visualize live frequency spectrum / FFT spectrogram of audio files. | [Open →](https://anything2anything-eight.vercel.app/tools/audio-spectrogram) |

</details>

<details>
<summary><strong>Synthesizers & Generators (6 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Tone Generator** | Generate precision Sine, Square, Sawtooth, and Triangle Web Audio frequencies. | [Open →](https://anything2anything-eight.vercel.app/tools/tone-generator) |
| **Noise Generator** | Play smooth White, Pink, or Brown ambient noise generated in real time. | [Open →](https://anything2anything-eight.vercel.app/tools/noise-generator) |
| **Metronome** | Sample-accurate Web Audio metronome with BPM slider, time signature & tap tempo. | [Open →](https://anything2anything-eight.vercel.app/tools/metronome) |
| **Binaural Beats** | Generate separate left/right ear frequencies for alpha/theta/beta binaural beats. | [Open →](https://anything2anything-eight.vercel.app/tools/binaural-beats) |
| **Frequency Sweep** | Sweep smoothly from start Hz to end Hz to test speakers and headphones. | [Open →](https://anything2anything-eight.vercel.app/tools/frequency-sweep) |
| **DTMF Generator** | Play authentic dual-tone multi-frequency phone keypad tones. | [Open →](https://anything2anything-eight.vercel.app/tools/dtmf-generator) |

</details>

<details>
<summary><strong>Recorders (Screen/Voice/Cam) (3 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Screen Recorder** | Record screen, window, or browser tab + system/mic audio locally to WebM. | [Open →](https://anything2anything-eight.vercel.app/tools/screen-recorder) |
| **Voice Recorder** | Record microphone audio with live waveform meter and download locally. | [Open →](https://anything2anything-eight.vercel.app/tools/voice-recorder) |
| **Webcam Recorder** | Record local camera + microphone video clips straight to WebM. | [Open →](https://anything2anything-eight.vercel.app/tools/webcam-recorder) |

</details>

<details>
<summary><strong>Video Tools & GIF (13 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Video To GIF** | Convert local video segments into smooth animated GIFs using gifenc. | [Open →](https://anything2anything-eight.vercel.app/tools/video-to-gif) |
| **Video Compress** | Re-encode video locally via Canvas + MediaRecorder with target scale and bitrate. | [Open →](https://anything2anything-eight.vercel.app/tools/video-compress) |
| **Video Trim** | Trim video start/end timestamps locally and re-record cleanly to WebM. | [Open →](https://anything2anything-eight.vercel.app/tools/video-trim) |
| **Extract Audio** | Extract the audio track from local video files to WAV. | [Open →](https://anything2anything-eight.vercel.app/tools/extract-audio) |
| **Video Frames** | Scrub videos and capture crisp full-resolution PNG frames. | [Open →](https://anything2anything-eight.vercel.app/tools/video-frames) |
| **Mute Video** | Strip audio tracks completely from video clips locally. | [Open →](https://anything2anything-eight.vercel.app/tools/mute-video) |
| **Video Converter** | Re-encode local video clips into portable browser WebM. | [Open →](https://anything2anything-eight.vercel.app/tools/video-converter) |
| **Video Resize** | Scale video resolution down to 1080p, 720p, or 480p locally. | [Open →](https://anything2anything-eight.vercel.app/tools/video-resize) |
| **Video Inspector** | Inspect video dimensions, aspect ratio, duration, and codec playback metadata. | [Open →](https://anything2anything-eight.vercel.app/tools/video-inspector) |
| **Video Thumbnails** | Generate an evenly spaced multi-frame thumbnail storyboard sheet from any video. | [Open →](https://anything2anything-eight.vercel.app/tools/video-thumbnails) |
| **Video Crop** | Crop video frames to 1:1, 16:9, or 9:16 social ratios locally. | [Open →](https://anything2anything-eight.vercel.app/tools/video-crop) |
| **Video Rotate** | Rotate sideways phone videos 90°, 180°, or 270° and export WebM. | [Open →](https://anything2anything-eight.vercel.app/tools/video-rotate) |
| **Video Speed** | Speed up or slow down video clips locally (0.5×–4×). | [Open →](https://anything2anything-eight.vercel.app/tools/video-speed) |

</details>

<details>
<summary><strong>Mockups, Frames & Icons (2 tools)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **GIF Maker** *(also in images)* | Encode multiple images into an animated GIF with custom FPS and loop settings. | [Open →](https://anything2anything-eight.vercel.app/tools/gif-maker) |
| **GIF Frames** *(also in images)* | Decode animated GIFs frame-by-frame and download individual PNGs or ZIP. | [Open →](https://anything2anything-eight.vercel.app/tools/gif-frames) |

</details>

<details>
<summary><strong>Metadata & Utilities (1 tool)</strong> — Click to expand tools</summary>

| Tool | What It Does | Explore Live |
| :--- | :--- | :--- |
| **Webcam Photo** *(also in images)* | Take mirror-toggled snapshots from your camera with filters and download locally. | [Open →](https://anything2anything-eight.vercel.app/tools/webcam-photo) |

</details>

</details>

---

## Tech Stack & Project Structure

- **Frontend**: React 19, TypeScript 7, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, `lucide-react`
- **Processing Libraries**: `pdf-lib`, `pdfjs-dist`, `jszip`, `tesseract.js`, `qrcode`, `jsqr`, `jsbarcode`, `js-yaml`, `marked`, `dompurify`, `gifenc`, `omggif`
- **SPA Routing**: Configured for Vercel (`vercel.json`) and Netlify/Cloudflare Pages (`public/_redirects`)

<details>
<summary><strong>Repository Directory Structure &amp; Local Commands</strong></summary>

```text
src/
  components/common/     # DropFileArea, CodeBlock
  components/layout/     # AppShell, CommandPalette (Ctrl+K), UniversalDropZone, ToolTile, ToolWorkbenchShell
  context/               # AppContext (theme, density, favorites, recent history, handoff state)
  data/                  # categories.ts, catalogPart1.ts, catalogPart2.ts, catalog.ts, guides.ts
  pages/                 # HomePage, CategoryPage, DirectoryPage, ToolPage, RecentPage, FavoritesPage, SettingsPage, InfoPage
  tools/ToolRouter.tsx   # Lazy-loading router across all 19 specialized browser engines
  tools/engines/         # ImageBatch, PhotoEditor, ImageCutout, ImageSuite, ImageTextEdit, PdfMergeOrganize, PdfStudio,
                         # JsonStudio, CsvStudio, DataStatsMock, DeveloperCrypto, RegexDiff, DevNetCode, TextMarkdown,
                         # DesignStudio, FilesCad, UtilitiesStudio, BusinessSocial, SecurityMedia
  utils/                 # fileHandoff, storage, pdfUtils, hashUtils, download, jsonTools, csvTools, dateMath, markdownTools
```

```bash
npm install     # Install dependencies
npm run dev     # Start local Vite dev workbench
npm run build   # Typecheck (tsc -b) & bundle production dist/
npm run lint    # Run oxlint across all source files
```

</details>
