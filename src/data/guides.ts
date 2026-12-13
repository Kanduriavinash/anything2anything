export interface InfoPageDoc {
  slug: string;
  section: 'guide' | 'compare' | 'alternative';
  title: string;
  subtitle: string;
  readTime: string;
  blocks: Array<{ heading: string; body: string[]; bullets?: string[] }>;
  relatedSlugs: string[];
}

export const INFO_DOCS: InfoPageDoc[] = [
  {
    slug: 'local-vs-cloud-tools',
    section: 'compare',
    title: 'Browser-Local Execution vs Cloud File Converters',
    subtitle: 'Why running PDF, image, CAD, audio, and security utilities locally eliminates upload risk and server queues.',
    readTime: '4 min read',
    blocks: [
      {
        heading: 'Zero Bytes Uploaded',
        body: [
          'Traditional online converters upload your PDFs, contracts, raw photos, API tokens, and CSV datasets to remote storage buckets before processing.',
          'anything2anything (A2A) runs WebAssembly, Canvas, Web Crypto, Web Audio, and pure-TypeScript parsers strictly inside your active browser tab.',
        ],
        bullets: [
          'Works cleanly for NDA documents, legal PDFs, client invoices, JWT tokens, and private keys',
          'No queue delays, file-count paywalls, or artificial watermarks',
          'Instant execution limited only by your local CPU and RAM',
        ],
      },
      {
        heading: 'Transparent Browser Boundaries',
        body: [
          'Client-side browsers also have real technical boundaries that A2A documents openly instead of faking.',
          'For example, pure-JS pdf-lib cannot decrypt or write AES/RC4 password-locked PDF streams directly, and proprietary binary .dwg or multi-slide .pptx layout engines require native desktop suites. Whenever a browser boundary applies, A2A offers a transparent local alternative (such as AES-256-GCM file encryption or local conversion instructions).',
        ],
      },
    ],
    relatedSlugs: ['pdf-studio', 'image-compress', 'encrypt-file', 'json-studio'],
  },
  {
    slug: 'iphone-safari-offline',
    section: 'guide',
    title: 'Using anything2anything Offline & on Mobile Safari',
    subtitle: 'How browser-local memory limits, Add to Home Screen, and tab caching work on desktop and mobile.',
    readTime: '3 min read',
    blocks: [
      {
        heading: 'Install as a Home Screen Web App',
        body: [
          'On iOS Safari or desktop Chromium, use Share -> Add to Home Screen (or Install App) to launch anything2anything without browser chrome.',
        ],
        bullets: [
          'Loaded tool bundles continue operating even if your Wi-Fi drops mid-task',
          'Preferences, Favorites, Recent history, and Invoice drafts persist locally in localStorage',
          'Temporary files dropped on the homepage are staged in IndexedDB and removed once consumed by a tool',
        ],
      },
      {
        heading: 'Mobile Canvas & PDF Memory Limits',
        body: [
          'Desktop browsers comfortably handle 32 MP images and ~150 MB PDFs. Mobile Safari caps individual Canvas allocations around ~16.7 MP, so batch resizing large camera photos down first prevents tab reloads.',
        ],
      },
    ],
    relatedSlugs: ['image-compress', 'pdf-merge', 'settings'],
  },
  {
    slug: 'merge-and-compress-pdf',
    section: 'guide',
    title: 'How to Merge, Reorder & Compress PDFs Without Uploading',
    subtitle: 'Step-by-step local workflow combining PDF Merge, Organizer, and Compression.',
    readTime: '3 min read',
    blocks: [
      {
        heading: '1. Combine Vector PDFs Losslessly',
        body: [
          'Open PDF Merge, drop multiple unencrypted PDFs in any order, reorder files with the up/down controls, set your output filename, and click Merge & Download PDF.',
          'Because pdf-lib copies original PDF pages directly at the object level, text remains selectable and vector graphics stay crisp.',
        ],
      },
      {
        heading: '2. Strip Metadata or Recompress Scan-Heavy Pages',
        body: [
          'If your merged document contains bloated scanner images or hidden XMP metadata, open it in PDF Compress to strip metadata or re-encode pages at a target DPI and JPEG quality.',
        ],
      },
    ],
    relatedSlugs: ['pdf-merge', 'pdf-compress', 'pdf-studio', 'pdf-redact'],
  },
  {
    slug: 'resize-images-to-webp',
    section: 'guide',
    title: 'Batch Convert & Resize Images to WebP for Fast Web Delivery',
    subtitle: 'Shrink PNG and JPEG assets locally while stripping sensitive GPS EXIF tags.',
    readTime: '3 min read',
    blocks: [
      {
        heading: 'Optimal WebP Settings',
        body: [
          'Drop a folder of product photos into Batch Compress or Image Convert, pick WebP at 78–85% quality, and set Max Width to 1600px or 1920px.',
          'Canvas encoding automatically strips camera EXIF and GPS coordinates and lets you export every optimized image in a single ZIP archive.',
        ],
      },
    ],
    relatedSlugs: ['image-compress', 'batch-convert', 'remove-metadata', 'photo-editor'],
  },
  {
    slug: 'ilovepdf-alternative',
    section: 'alternative',
    title: 'Zero-Upload Browser Alternative to Cloud PDF Suites',
    subtitle: 'Merge, split, rotate, watermark, Bates-stamp, redact, and inspect PDFs on your own device.',
    readTime: '3 min read',
    blocks: [
      {
        heading: 'Why Keep PDFs Off Remote Servers',
        body: [
          'Tax returns, passports, employment contracts, and engineering schematics should never pass through third-party upload queues just to rotate a page or add page numbers.',
          'anything2anything runs 60+ PDF workflows locally in your browser with zero file-count caps and zero watermarks.',
        ],
      },
    ],
    relatedSlugs: ['pdf-studio', 'pdf-merge', 'pdf-split', 'pdf-redact'],
  },
  {
    slug: 'tinypng-alternative',
    section: 'alternative',
    title: 'Private Batch Image Compression & WebP Studio',
    subtitle: 'Compress unlimited PNG, JPEG, and WebP batches locally with zero 20-file limits.',
    readTime: '2 min read',
    blocks: [
      {
        heading: 'No Upload Queues, No Per-File Limits',
        body: [
          'Drop dozens of images at once into Image Compressor or Batch Images, compare exact byte savings side by side, and download everything zipped.',
        ],
      },
    ],
    relatedSlugs: ['image-compress', 'batch-compress', 'image-resize', 'webp-to-png'],
  },
  {
    slug: 'smallpdf-alternative',
    section: 'alternative',
    title: 'Local Document Workbench Without Subscriptions or Limits',
    subtitle: 'Full vector PDF organization, Bates numbering, signature stamping, and raster redaction.',
    readTime: '3 min read',
    blocks: [
      {
        heading: 'Built for Sensitive Document Workflows',
        body: [
          'Unlike cloud PDF editors limited to two free tasks per day, anything2anything executes all PDF editing, form/signature placement, and text extraction locally in RAM.',
        ],
      },
    ],
    relatedSlugs: ['pdf-studio', 'pdf-sign', 'pdf-bates-numbering', 'pdf-to-text'],
  },
];

export const HOME_FAQS = [
  {
    q: 'Are any files or pasted secrets uploaded to a server?',
    a: 'No. Every tool in anything2anything executes strictly inside your browser using Web APIs (Canvas, Web Crypto, Web Audio, MediaRecorder, IndexedDB) and client-side libraries (pdf-lib, pdfjs-dist, JSZip, QR/Barcode/YAML/Markdown engines). Only the HTTP Client tool issues outbound requests when you explicitly click Send.',
  },
  {
    q: 'How does the Universal Drop Zone work?',
    a: 'Drop any file or paste with Ctrl+V/Cmd+V on the home workbench. A2A inspects magic header bytes and file structure locally, stages the buffer temporarily in IndexedDB, and highlights matching tools. Once you click a tool, it consumes the staged file immediately and clears the buffer.',
  },
  {
    q: 'Is anything2anything really free with no watermarks or accounts?',
    a: 'Yes. All 500+ tools across all 12 categories work without sign-ups, usage quotas, or forced watermarks (even Invoice PDFs export completely clean).',
  },
  {
    q: 'What happens to my Favorites, Recent History, and Draft Invoices?',
    a: 'Everything is saved locally in your browser localStorage under a2a.* keys. You can inspect exact storage usage or wipe all local data anytime from the Settings page.',
  },
  {
    q: 'Why are PDF password encryption and native DOCX/PPTX layout conversion handled differently?',
    a: 'Pure client-side JavaScript PDF writers (pdf-lib) do not natively implement PDF AES/RC4 encryption/decryption streams, and full Word/PowerPoint pagination engines are desktop/server binaries. A2A flags those boundaries honestly and provides local AES-256-GCM encrypted file containers plus basic DOCX XML text-to-PDF extraction.',
  },
  {
    q: 'How do I navigate quickly across 500+ tools?',
    a: 'Press Ctrl+K (or Cmd+K on Mac, or "/" when not typing) anywhere in the app to open the Command Launcher. Search by tool name, category code (IMG, PDF, DEV), or file format (webp, dxf, jwt, yaml).',
  },
];
