import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DIST = path.resolve('dist');
const ORIGIN = 'https://anything2anything-eight.vercel.app';

const categories = [
  { slug: 'images', name: 'Image tools', description: 'Compress, resize, crop, convert and edit PNG, JPEG, WebP, AVIF and GIF images in your browser.', tools: ['image-compress', 'image-convert', 'photo-editor'] },
  { slug: 'pdf', name: 'PDF tools', description: 'Merge, split, compress, inspect, annotate and convert PDF files with browser-based tools.', tools: ['pdf-merge', 'pdf-split', 'pdf-compress', 'images-to-pdf', 'pdf-to-images'] },
  { slug: 'data', name: 'Data tools', description: 'Work with structured data formats, tables, JSON, CSV, YAML and data conversion utilities.', tools: [] },
  { slug: 'developer', name: 'Developer tools', description: 'Use browser-based developer utilities for formatting, encoding, debugging, networking and code workflows.', tools: [] },
  { slug: 'text', name: 'Text tools', description: 'Format, clean, count, transform and analyze text and Markdown with free browser tools.', tools: [] },
  { slug: 'design', name: 'Design tools', description: 'Create color palettes, gradients, CSS effects, SVG assets and accessible design values.', tools: [] },
  { slug: 'files', name: 'File tools', description: 'Inspect, archive, hash, encrypt and work with common files and CAD/vector formats.', tools: [] },
  { slug: 'utilities', name: 'Utility tools', description: 'Use practical online utilities including QR codes, barcodes, calculators, unit converters and date tools.', tools: ['qr-generator'] },
  { slug: 'business', name: 'Business tools', description: 'Create invoices, receipts, purchase orders and use pricing, margin, marketing and finance calculators.', tools: [] },
  { slug: 'social', name: 'Social media tools', description: 'Create social graphics, resize images for platforms, format captions and prepare posts.', tools: [] },
  { slug: 'security', name: 'Security tools', description: 'Generate passwords and keys, inspect tokens, encrypt data and manage privacy-focused utilities locally.', tools: [] },
  { slug: 'media', name: 'Audio and video tools', description: 'Record, trim, inspect and convert supported audio and video files in your browser.', tools: [] }
];

const tools = [
  {
    slug: 'pdf-merge', title: 'PDF Merge', seoTitle: 'Merge PDF Files Online for Free — PDF Merge | A2A',
    description: 'Combine multiple unencrypted PDF files into one PDF in your browser. Reorder input files, choose an output filename and download the merged document.',
    detail: 'PDF Merge combines multiple unencrypted PDF documents into a single PDF. The tool supports file reordering and a custom output filename.',
    steps: ['Select or drop the PDF files you want to combine.', 'Reorder the selected files into the sequence you need.', 'Enter an output filename and run the merge.', 'Download the combined PDF to your device.'],
    related: ['pdf-split', 'pdf-compress', 'pdf-studio']
  },
  {
    slug: 'pdf-compress', title: 'PDF Compress', seoTitle: 'Compress PDF Online for Free — PDF Compressor | A2A',
    description: 'Reduce PDF file size in your browser using object re-save, metadata stripping or raster compression with adjustable DPI settings.',
    detail: 'PDF Compress offers different ways to reduce document size. Depending on the document, you can re-save PDF objects, strip metadata or use raster compression with tunable DPI settings.',
    steps: ['Select a PDF file.', 'Choose the compression approach available for your document.', 'Adjust raster DPI settings when using raster compression.', 'Review the result and download the compressed PDF.'],
    related: ['pdf-merge', 'pdf-split', 'pdf-size-analyzer']
  },
  {
    slug: 'pdf-split', title: 'PDF Split', seoTitle: 'Split PDF Online for Free — PDF Splitter | A2A',
    description: 'Split a PDF by page ranges, fixed-size chunks or individual pages, then download the resulting files in a ZIP archive.',
    detail: 'PDF Split separates a PDF into smaller documents. You can split by page ranges, fixed chunks or individual pages and download the output as a ZIP file.',
    steps: ['Choose the PDF you want to separate.', 'Select page ranges, fixed chunks or single-page splitting.', 'Run the split operation.', 'Download the generated ZIP archive.'],
    related: ['pdf-merge', 'pdf-to-images', 'pdf-studio']
  },
  {
    slug: 'images-to-pdf', title: 'Images to PDF Converter', seoTitle: 'Convert Images to PDF Online — JPG PNG WebP to PDF | A2A',
    description: 'Combine JPG, PNG and WebP images into a PDF sized to A4 or fitted to the images, directly in your browser.',
    detail: 'Images to PDF turns supported image files into a single PDF document. It supports JPG, PNG and WebP input, with A4 and fit-to-image page sizing.',
    steps: ['Select JPG, PNG or WebP images.', 'Choose A4 page sizing or fit pages to the image dimensions.', 'Create the PDF.', 'Download the generated document.'],
    related: ['pdf-to-images', 'pdf-merge', 'image-convert']
  },
  {
    slug: 'pdf-to-images', title: 'PDF to Images Converter', seoTitle: 'Convert PDF to Images Online — PDF to PNG JPG WebP | A2A',
    description: 'Render PDF pages as PNG, JPEG or WebP images locally in your browser.',
    detail: 'PDF to Images renders the pages of a PDF into image files. Choose PNG, JPEG or WebP output for the page images.',
    steps: ['Select a PDF.', 'Choose PNG, JPEG or WebP as the output format.', 'Render the PDF pages.', 'Save the generated images to your device.'],
    related: ['images-to-pdf', 'pdf-to-jpg', 'pdf-to-png']
  },
  {
    slug: 'image-compress', title: 'Image Compress', seoTitle: 'Compress Images Online for Free — PNG JPG WebP | A2A',
    description: 'Compress PNG, JPEG and WebP images in your browser with a live file-size savings readout and EXIF metadata stripping.',
    detail: 'Image Compress helps reduce the size of PNG, JPEG and WebP images. It shows byte savings while processing and strips EXIF metadata from the exported image.',
    steps: ['Select an image.', 'Choose the available output and quality settings.', 'Check the before-and-after file size and savings.', 'Download the optimized image.'],
    related: ['image-resize', 'image-convert', 'batch-compress']
  },
  {
    slug: 'image-convert', title: 'Image Convert', seoTitle: 'Convert Images Online for Free — JPG PNG WebP AVIF | A2A',
    description: 'Convert images between WebP, PNG, JPEG, AVIF, BMP and GIF formats in your browser.',
    detail: 'Image Convert changes supported image files between WebP, PNG, JPEG, AVIF, BMP and GIF formats using browser-side processing.',
    steps: ['Select an image file.', 'Choose the output format you need.', 'Run the conversion and check the exported file.', 'Download the converted image.'],
    related: ['image-compress', 'jpg-to-png', 'png-to-jpg']
  },
  {
    slug: 'photo-editor', title: 'Photo Editor', seoTitle: 'Free Online Photo Editor — Edit Images in Your Browser | A2A',
    description: 'Edit photos in your browser with brightness, contrast, saturation, blur, rotation, crop and preset adjustments.',
    detail: 'Photo Editor provides common image adjustments including brightness, contrast, saturation, blur, rotation, cropping and visual presets.',
    steps: ['Select a photo.', 'Adjust brightness, contrast, saturation or blur.', 'Rotate or crop the image and apply a preset when useful.', 'Export the edited result.'],
    related: ['image-compress', 'image-resize', 'image-crop']
  },
  {
    slug: 'qr-generator', title: 'QR Generator', seoTitle: 'Free QR Code Generator — Create QR Codes Online | A2A',
    description: 'Generate QR codes for links, Wi-Fi, vCards, email, SMS and geographic locations, with SVG and PNG export.',
    detail: 'QR Generator creates QR codes for common data types including URLs, Wi-Fi details, contact cards, email, SMS and geographic locations. Export formats include SVG and PNG.',
    steps: ['Choose the kind of QR code you need.', 'Enter the information to encode.', 'Generate and preview the QR code.', 'Download it as SVG or PNG.'],
    related: ['barcode-generator', 'image-convert', 'social-image-maker']
  }
];

const guides = [
  {
    path: '/guides/merge-and-compress-pdf',
    title: 'How to Merge, Reorder and Compress PDFs Without Uploading',
    description: 'A practical guide to combining PDF documents, arranging them and reducing file size with browser-based tools.',
    sections: [
      ['Combine PDF documents', 'Open PDF Merge, select multiple unencrypted PDFs, arrange them in the required order and download the merged document.'],
      ['Reduce the output size', 'Open the merged file in PDF Compress. Depending on the document, use object re-save, metadata stripping or raster compression with a suitable DPI setting.']
    ],
    related: ['pdf-merge', 'pdf-compress', 'pdf-split']
  },
  {
    path: '/guides/resize-images-to-webp',
    title: 'How to Resize and Convert Images to WebP',
    description: 'Learn a browser-based workflow for resizing images and exporting WebP files for websites.',
    sections: [
      ['Choose the image workflow', 'Use Image Resize to set dimensions, or Image Compress to reduce the file size of supported image formats.'],
      ['Convert to WebP', 'Use Image Convert to export a supported image as WebP, then inspect the resulting file before publishing it.']
    ],
    related: ['image-resize', 'image-compress', 'image-convert']
  },
  {
    path: '/compare/local-vs-cloud-tools',
    title: 'Browser-Local Tools vs Cloud File Converters',
    description: 'Understand the practical difference between browser-local file processing and services that upload files to remote servers.',
    sections: [
      ['Browser-local processing', 'A2A tools are designed to process supported files in the active browser, reducing the need to send those files to a remote conversion service.'],
      ['Know the limits', 'Browser memory, file format support and device performance still matter. Check each tool description and keep a backup of important originals.']
    ],
    related: ['pdf-merge', 'image-compress', 'photo-editor']
  }
];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, function (char) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char];
  });
}

function setMeta(html, attribute, key, value) {
  const pattern = new RegExp('<meta[^>]*' + attribute + '="' + key + '"[^>]*>', 'i');
  const tag = '<meta ' + attribute + '="' + key + '" content="' + escapeHtml(value) + '" />';
  if (pattern.test(html)) return html.replace(pattern, tag);
  return html.replace('</head>', '  ' + tag + '\n</head>');
}

function setCanonical(html, url) {
  const pattern = /<link[^>]*rel="canonical"[^>]*>/i;
  const tag = '<link rel="canonical" href="' + escapeHtml(url) + '" />';
  if (pattern.test(html)) return html.replace(pattern, tag);
  return html.replace('</head>', '  ' + tag + '\n</head>');
}

function updateHead(template, page) {
  const url = ORIGIN + page.path;
  let html = template.replace(/<title>[\s\S]*?<\/title>/i, '<title>' + escapeHtml(page.title) + '</title>');
  html = setMeta(html, 'name', 'description', page.description);
  html = setMeta(html, 'name', 'robots', 'index,follow,max-image-preview:large');
  html = setMeta(html, 'property', 'og:type', 'website');
  html = setMeta(html, 'property', 'og:site_name', 'anything2anything');
  html = setMeta(html, 'property', 'og:title', page.title);
  html = setMeta(html, 'property', 'og:description', page.description);
  html = setMeta(html, 'property', 'og:url', url);
  html = setMeta(html, 'name', 'twitter:card', 'summary');
  html = setMeta(html, 'name', 'twitter:title', page.title);
  html = setMeta(html, 'name', 'twitter:description', page.description);
  html = setCanonical(html, url);

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    url: url,
    description: page.description,
    isPartOf: { '@type': 'WebSite', name: 'anything2anything', url: ORIGIN }
  };
  const jsonLd = '<script type="application/ld+json">' + JSON.stringify(schema).replace(/</g, '\\u003c') + '</script>';
  return html.replace('</head>', '  ' + jsonLd + '\n</head>');
}

function pageStyles() {
  return '<style>' +
    'body{margin:0;background:#f8fafc;color:#0f172a;font:16px/1.65 Inter,system-ui,-apple-system,Segoe UI,sans-serif}' +
    '.seo-fallback{max-width:900px;margin:0 auto;padding:28px 20px 64px}' +
    '.seo-header{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:12px 0 24px;border-bottom:1px solid #e2e8f0;margin-bottom:32px}' +
    '.seo-brand{font-weight:750;font-size:18px;color:#047857;text-decoration:none}' +
    '.seo-pill{font-size:13px;color:#475569}' +
    '.seo-fallback h1{font-size:clamp(30px,5vw,44px);line-height:1.12;letter-spacing:-.035em;margin:12px 0 16px}' +
    '.seo-fallback h2{font-size:22px;margin:30px 0 8px}' +
    '.seo-fallback p,.seo-fallback li{color:#475569}' +
    '.seo-lead{font-size:19px;max-width:760px}' +
    '.seo-cta{display:inline-block;background:#047857;color:#fff;text-decoration:none;font-weight:650;padding:11px 16px;border-radius:9px;margin:12px 0 8px}' +
    '.seo-links{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;padding:0;list-style:none}' +
    '.seo-links a{display:block;padding:14px;border:1px solid #e2e8f0;border-radius:10px;color:#065f46;text-decoration:none;background:#fff}' +
    '.seo-breadcrumb{font-size:13px;color:#64748b}.seo-breadcrumb a{color:#047857}' +
    '.seo-footer{border-top:1px solid #e2e8f0;margin-top:40px;padding-top:18px;font-size:13px;color:#64748b}' +
    '@media(prefers-color-scheme:dark){body{background:#06080c;color:#e6edf3}.seo-header,.seo-footer{border-color:#1c2635}.seo-fallback p,.seo-fallback li,.seo-pill{color:#94a3b8}.seo-links a{background:#0b1017;border-color:#1c2635;color:#34d399}}' +
    '</style>';
}

function renderToolLinks(slugs) {
  return '<ul class="seo-links">' + slugs.map(function (slug) {
    const tool = tools.find(function (item) { return item.slug === slug; });
    const label = tool ? tool.title : slug.replace(/-/g, ' ');
    return '<li><a href="/tools/' + escapeHtml(slug) + '">' + escapeHtml(label) + ' <span aria-hidden="true">→</span></a></li>';
  }).join('') + '</ul>';
}

function renderCategoryLinks() {
  return '<ul class="seo-links">' + categories.map(function (category) {
    return '<li><a href="/' + escapeHtml(category.slug) + '">' + escapeHtml(category.name) + ' <span aria-hidden="true">→</span></a></li>';
  }).join('') + '</ul>';
}

function renderBody(page) {
  let content = '';
  if (page.kind === 'tool') {
    content = '<nav class="seo-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/tools">All tools</a> / ' + escapeHtml(page.title) + '</nav>' +
      '<h1>' + escapeHtml(page.heading) + '</h1>' +
      '<p class="seo-lead">' + escapeHtml(page.description) + '</p>' +
      '<a class="seo-cta" href="/tools/' + escapeHtml(page.slug) + '">Open ' + escapeHtml(page.title) + '</a>' +
      '<section><h2>What this tool does</h2><p>' + escapeHtml(page.detail) + '</p></section>' +
      '<section><h2>How to use ' + escapeHtml(page.title) + '</h2><ol>' + page.steps.map(function (step) { return '<li>' + escapeHtml(step) + '</li>'; }).join('') + '</ol></section>' +
      '<section><h2>Explore related tools</h2>' + renderToolLinks(page.related) + '</section>' +
      '<section><h2>Frequently asked questions</h2><h3>Do I need to create an account?</h3><p>No account is required to use A2A tools.</p><h3>Do I need to upload my file to a converter server?</h3><p>This tool is designed to process supported files in your browser. Its core workflow does not require sending your file to a remote conversion service.</p></section>';
  } else if (page.kind === 'category') {
    content = '<nav class="seo-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> / ' + escapeHtml(page.title) + '</nav>' +
      '<h1>Free Online ' + escapeHtml(page.name) + '</h1>' +
      '<p class="seo-lead">' + escapeHtml(page.description) + '</p>' +
      '<p>Explore the available ' + escapeHtml(page.name.toLowerCase()) + ' in anything2anything. Open a tool to see its supported formats, options and workflow.</p>' +
      (page.tools.length ? '<h2>Popular ' + escapeHtml(page.name.toLowerCase()) + '</h2>' + renderToolLinks(page.tools) : '<h2>Browse the directory</h2><p>Visit the full tools directory to explore the available utilities in this category.</p><a class="seo-cta" href="/tools">Browse all tools</a>');
  } else if (page.kind === 'guide') {
    content = '<nav class="seo-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> / Guides</nav>' +
      '<h1>' + escapeHtml(page.title) + '</h1><p class="seo-lead">' + escapeHtml(page.description) + '</p>' +
      page.sections.map(function (section) { return '<section><h2>' + escapeHtml(section[0]) + '</h2><p>' + escapeHtml(section[1]) + '</p></section>'; }).join('') +
      '<section><h2>Related tools</h2>' + renderToolLinks(page.related) + '</section>';
  } else if (page.kind === 'directory') {
    content = '<nav class="seo-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> / All tools</nav>' +
      '<h1>Free Online Tools for PDF, Images, Files and More</h1>' +
      '<p class="seo-lead">Find browser-based tools for converting, compressing and editing supported files, plus utilities for text, data, design, security and development.</p>' +
      '<p>anything2anything brings everyday utilities together in one place. Browse a category or open a tool to check its exact capabilities and supported formats.</p>' +
      '<h2>Browse categories</h2>' + renderCategoryLinks() +
      '<h2>Featured tools</h2>' + renderToolLinks(tools.map(function (tool) { return tool.slug; }));
  } else {
    content = '<h1>Free Online PDF, Image and File Tools</h1>' +
      '<p class="seo-lead">Use free online PDF tools, image editors, file converters and developer utilities. Convert, compress and edit supported files in your browser.</p>' +
      '<p>anything2anything brings everyday utilities together in one place. Browse a category or open a tool to check its exact capabilities and supported formats.</p>' +
      '<a class="seo-cta" href="/tools">Explore all tools</a>' +
      '<h2>Browse categories</h2>' + renderCategoryLinks() +
      '<h2>Popular tools</h2>' + renderToolLinks(['pdf-merge', 'pdf-compress', 'pdf-split', 'image-compress', 'image-convert', 'photo-editor', 'qr-generator']);
  }

  return pageStyles() +
    '<div class="seo-fallback">' +
    '<header class="seo-header"><a class="seo-brand" href="/">anything2anything</a><span class="seo-pill">Free browser-based tools · No account required</span></header>' +
    '<main>' + content + '</main>' +
    '<footer class="seo-footer">anything2anything · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/tools">All tools</a></footer>' +
    '</div>';
}

async function writePage(template, page) {
  const outputPath = page.path === '/'
    ? path.join(DIST, 'index.html')
    : path.join(DIST, page.path.replace(/^\/+/, ''), 'index.html');
  await mkdir(path.dirname(outputPath), { recursive: true });
  let html = updateHead(template, page);
  const rootPattern = /<div id="root">\s*<\/div>/i;
  if (!rootPattern.test(html)) {
    throw new Error('Could not find the empty #root mount in dist/index.html. Check the Vite HTML template before prerendering.');
  }
  html = html.replace(rootPattern, '<div id="root">' + renderBody(page) + '</div>');
  await writeFile(outputPath, html, 'utf8');
}

async function main() {
  const template = await readFile(path.join(DIST, 'index.html'), 'utf8');
  const pages = [
    {
      kind: 'home',
      path: '/',
      title: 'anything2anything — Free Online PDF, Image and File Tools',
      description: 'Use free online PDF tools, image editors, file converters and developer utilities. Convert, compress and edit supported files in your browser.'
    },
    {
      kind: 'directory',
      path: '/tools',
      title: 'All Free Online Tools — PDF, Image, File and Developer Utilities | A2A',
      description: 'Browse free online PDF converters, image editors, file converters, QR tools, developer utilities and more in one place.'
    },
    ...categories.map(function (category) {
      return {
        kind: 'category',
        path: '/' + category.slug,
        title: category.name + ' — Free Online ' + category.name + ' | anything2anything',
        name: category.name,
        description: category.description,
        tools: category.tools
      };
    }),
    ...tools.map(function (tool) {
      return {
        kind: 'tool',
        path: '/tools/' + tool.slug,
        slug: tool.slug,
        title: tool.seoTitle,
        heading: tool.seoTitle.replace(/ \| A2A$/, ''),
        description: tool.description,
        detail: tool.detail,
        steps: tool.steps,
        related: tool.related
      };
    }),
    ...guides.map(function (guide) {
      return {
        kind: 'guide',
        path: guide.path,
        title: guide.title + ' | anything2anything',
        description: guide.description,
        sections: guide.sections,
        related: guide.related
      };
    })
  ];

  for (const page of pages) await writePage(template, page);
  console.log('Pre-rendered ' + pages.length + ' SEO landing pages into dist/.');
}

main().catch(function (error) {
  console.error('SEO pre-render failed:', error);
  process.exitCode = 1;
});
