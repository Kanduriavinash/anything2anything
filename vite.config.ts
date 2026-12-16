import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { TOOL_CATALOG, getDefaultFaqs, getDefaultSteps, getRelatedTools, getToolsForCategory } from './src/data/catalog.ts'
import { CATEGORIES } from './src/data/categories.ts'
import { INFO_DOCS } from './src/data/guides.ts'

const SITE_ORIGIN = 'https://anything2anything-eight.vercel.app'

type SeoPage = {
  path: string
  title: string
  description: string
  content: string
  noindex?: boolean
  schema?: Record<string, unknown>
}

function escapeHtml(value: string): string {
  const entities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }
  return value.replace(/[&<>"']/g, (char) => entities[char] ?? char)
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function setMetaTag(html: string, key: string, value: string, attribute = 'name'): string {
  const matcher = new RegExp('<meta(?=[^>]*' + attribute + '="' + escapeRegExp(key) + '")[^>]*>', 'i')
  const tag = '<meta ' + attribute + '="' + escapeHtml(key) + '" content="' + escapeHtml(value) + '" />'
  return matcher.test(html) ? html.replace(matcher, tag) : html.replace('</head>', '  ' + tag + '\n</head>')
}

function setCanonical(html: string, url: string): string {
  const matcher = /<link[^>]*rel="canonical"[^>]*>/i
  const tag = '<link rel="canonical" href="' + escapeHtml(url) + '" />'
  return matcher.test(html) ? html.replace(matcher, tag) : html.replace('</head>', '  ' + tag + '\n</head>')
}

function updateHead(template: string, page: SeoPage): string {
  const url = SITE_ORIGIN + page.path
  let html = template.replace(new RegExp('<title>[^<]*</title>', 'i'), '<title>' + escapeHtml(page.title) + '</title>')
  html = setMetaTag(html, 'description', page.description)
  html = setMetaTag(html, 'robots', page.noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large')
  html = setMetaTag(html, 'og:type', 'website', 'property')
  html = setMetaTag(html, 'og:site_name', 'anything2anything', 'property')
  html = setMetaTag(html, 'og:title', page.title, 'property')
  html = setMetaTag(html, 'og:description', page.description, 'property')
  html = setMetaTag(html, 'og:url', url, 'property')
  html = setMetaTag(html, 'twitter:card', 'summary')
  html = setMetaTag(html, 'twitter:title', page.title)
  html = setMetaTag(html, 'twitter:description', page.description)
  html = setCanonical(html, url)

  const jsonLd = page.schema
    ? '<script type="application/ld+json">' + JSON.stringify(page.schema).replace(/</g, '\\u003c') + '</script>'
    : ''
  if (jsonLd) html = html.replace('</head>', '  ' + jsonLd + '\n</head>')

  const rootMarker = '<div id="root"></div>'
  if (!html.includes(rootMarker)) throw new Error('Could not find the #root placeholder in dist/index.html')
  return html.replace(rootMarker, '<div id="root">' + page.content + '</div>')
}

function link(path: string, label: string): string {
  return `<a href="${escapeHtml(path)}" style="color:var(--accent-emerald,#059669);text-decoration:underline;text-underline-offset:3px">${escapeHtml(label)}</a>`
}

function pageMain(title: string, description: string, body: string): string {
  return `<main id="seo-prerendered-content" style="max-width:1100px;margin:0 auto;padding:28px 18px;line-height:1.65">
    <nav aria-label="Breadcrumb" style="font-size:14px;margin-bottom:18px">${link('/', 'Home')} <span aria-hidden="true">/</span> <span>${escapeHtml(title)}</span></nav>
    <header style="margin-bottom:26px">
      <h1 style="font-size:clamp(28px,4vw,42px);line-height:1.15;font-weight:750;margin:0 0 12px">${escapeHtml(title)}</h1>
      <p style="font-size:17px;max-width:850px;margin:0;opacity:.82">${escapeHtml(description)}</p>
    </header>
    ${body}
  </main>`
}

function listLinks(items: Array<{ path: string; label: string; description?: string }>): string {
  return `<ul style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;padding:0;list-style:none">
    ${items.map((item) => `<li style="padding:12px 14px;border:1px solid var(--border-subtle,#ddd);border-radius:10px">
      <div style="font-weight:650">${link(item.path, item.label)}</div>
      ${item.description ? `<p style="font-size:13px;margin:5px 0 0;opacity:.75">${escapeHtml(item.description)}</p>` : ''}
    </li>`).join('')}
  </ul>`
}

function makeHomePage(): SeoPage {
  const featured = TOOL_CATALOG.filter((tool) => tool.featured).slice(0, 24)
  const body = `
    <section>
      <h2>Free online converters, editors and everyday tools</h2>
      <p>anything2anything (A2A) brings ${TOOL_CATALOG.length} browser-based utilities together in one place. Convert and manage files, compress images, work with PDFs, format data and use developer tools without creating an account.</p>
      <p>Files are processed in your browser for tools that support local processing. Review each tool's instructions and limitations before using it for important documents.</p>
    </section>
    <section>
      <h2>Browse tools by category</h2>
      ${listLinks(CATEGORIES.map((category) => ({
        path: `/${category.id}`,
        label: `${category.name} tools`,
        description: category.shortDesc,
      })))}
    </section>
    <section>
      <h2>Popular free online tools</h2>
      ${listLinks(featured.map((tool) => ({
        path: `/tools/${tool.slug}`,
        label: tool.title,
        description: tool.description,
      })))}
      <p>${link('/tools', 'Browse the complete tool directory')}.</p>
    </section>`
  return {
    path: '/',
    title: 'anything2anything — Free Online PDF, Image & File Tools',
    description: 'Free online PDF converters, image editors, file converters and developer tools. Compress, convert and edit files privately in your browser with no sign-up.',
    content: pageMain('Free online PDF, image and file tools', 'Convert, compress, edit and manage everyday files with hundreds of free browser-based utilities.', body),
    schema: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'anything2anything',
      alternateName: 'A2A',
      url: SITE_ORIGIN,
      description: 'Free browser-based file converters, PDF utilities, image editors and developer tools.',
    },
  }
}

function makeDirectoryPage(): SeoPage {
  const body = CATEGORIES.map((category) => {
    const tools = getToolsForCategory(category.id)
    return `<section>
      <h2>${escapeHtml(category.name)} tools</h2>
      <p>${escapeHtml(category.shortDesc)}</p>
      ${listLinks(tools.map((tool) => ({
        path: `/tools/${tool.slug}`,
        label: tool.title,
        description: tool.description,
      })))}
    </section>`
  }).join('')
  return {
    path: '/tools',
    title: 'All Free Online Tools — anything2anything',
    description: 'Browse free online PDF converters, image editors, file converters, JSON tools, developer utilities and more. No sign-up required.',
    content: pageMain('All free online tools', `Explore ${TOOL_CATALOG.length} tools across ${CATEGORIES.length} categories.`, body),
  }
}

function makeCategoryPage(category: (typeof CATEGORIES)[number]): SeoPage {
  const tools = getToolsForCategory(category.id)
  const body = `
    <section>
      <h2>Free ${escapeHtml(category.name.toLowerCase())} utilities</h2>
      <p>${escapeHtml(category.shortDesc)}</p>
      ${listLinks(tools.map((tool) => ({
        path: `/tools/${tool.slug}`,
        label: tool.title,
        description: tool.description,
      })))}
    </section>
    <p>Explore more categories in the ${link('/tools', 'complete free online tools directory')}.</p>`
  return {
    path: `/${category.id}`,
    title: `${category.name} Tools — Free Online ${category.name} Utilities | anything2anything`,
    description: `${category.shortDesc} Use free ${category.name.toLowerCase()} tools online with browser-based processing.`,
    content: pageMain(`Free online ${category.name.toLowerCase()} tools`, category.shortDesc, body),
  }
}

function makeToolPage(tool: (typeof TOOL_CATALOG)[number]): SeoPage {
  const steps = getDefaultSteps(tool)
  const faqs = getDefaultFaqs(tool)
  const related = getRelatedTools(tool, 6)
  const category = CATEGORIES.find((item) => item.id === tool.category)
  const body = `
    <section>
      <h2>What does ${escapeHtml(tool.title)} do?</h2>
      <p>${escapeHtml(tool.description)}</p>
      <p>Open the interactive ${escapeHtml(tool.title)} tool on this page to work with supported inputs and export your result. This tool is part of the ${link(`/${tool.category}`, `${category?.name ?? 'tools'} category`)}.</p>
    </section>
    <section>
      <h2>How to use ${escapeHtml(tool.title)}</h2>
      <ol>${steps.map((step) => `<li style="margin:6px 0">${escapeHtml(step)}</li>`).join('')}</ol>
    </section>
    <section>
      <h2>Frequently asked questions</h2>
      ${faqs.map((faq) => `<details style="padding:12px 0;border-bottom:1px solid var(--border-subtle,#ddd)">
        <summary style="font-weight:650;cursor:pointer">${escapeHtml(faq.q)}</summary>
        <p style="margin:8px 0 0">${escapeHtml(faq.a)}</p>
      </details>`).join('')}
    </section>
    <section>
      <h2>Related tools</h2>
      ${listLinks(related.map((item) => ({
        path: `/tools/${item.slug}`,
        label: item.title,
        description: item.description,
      })))}
    </section>`
  const description = `${tool.description} Free browser-based utility with no sign-up.`.slice(0, 158)
  return {
    path: `/tools/${tool.slug}`,
    title: `${tool.title} Online — Free ${tool.title} Tool | anything2anything`,
    description,
    content: pageMain(tool.title, tool.description, body),
    schema: {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: tool.title,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
      url: `${SITE_ORIGIN}/tools/${tool.slug}`,
      description: tool.description,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
  }
}

function makeDocPage(doc: (typeof INFO_DOCS)[number]): SeoPage {
  const prefix = doc.section === 'compare' ? 'compare' : doc.section === 'alternative' ? 'alternatives' : 'guides'
  const body = doc.blocks.map((block) => `<section>
    <h2>${escapeHtml(block.heading)}</h2>
    ${block.body.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}
    ${block.bullets ? `<ul>${block.bullets.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : ''}
  </section>`).join('')
  const related = doc.relatedSlugs
    .map((slug) => TOOL_CATALOG.find((tool) => tool.slug === slug))
    .filter((tool): tool is (typeof TOOL_CATALOG)[number] => Boolean(tool))
  return {
    path: `/${prefix}/${doc.slug}`,
    title: `${doc.title} | anything2anything`,
    description: doc.subtitle,
    content: pageMain(doc.title, doc.subtitle, `${body}<section><h2>Related tools</h2>${listLinks(related.map((tool) => ({ path: `/tools/${tool.slug}`, label: tool.title, description: tool.description })))}</section>`),
  }
}

function makeUtilityPage(path: string, title: string, description: string): SeoPage {
  return {
    path,
    title: `${title} — anything2anything`,
    description,
    noindex: true,
    content: pageMain(title, description, `<p>This personal workspace page is available in the interactive application. Return to the ${link('/', 'A2A home page')} or ${link('/tools', 'browse all tools')}.</p>`),
  }
}

function seoPrerenderPlugin(): Plugin {
  return {
    name: 'a2a-seo-prerender',
    apply: 'build',
    async closeBundle() {
      const outDir = resolve(process.cwd(), 'dist')
      const template = await readFile(resolve(outDir, 'index.html'), 'utf8')
      const pages: SeoPage[] = [
        makeHomePage(),
        makeDirectoryPage(),
        ...CATEGORIES.map(makeCategoryPage),
        ...TOOL_CATALOG.map(makeToolPage),
        ...INFO_DOCS.map(makeDocPage),
        {
          path: '/privacy',
          title: 'Privacy Policy — anything2anything',
          description: 'Learn how anything2anything processes files locally in your browser and what information is stored on your device.',
          content: pageMain('Privacy policy', 'Learn how A2A handles files, browser storage and analytics.', '<section><h2>Browser-local processing</h2><p>Many A2A tools process files directly in your browser. Check the individual tool description for its exact behavior and any limitations.</p></section>'),
        },
        {
          path: '/terms',
          title: 'Terms of Use — anything2anything',
          description: 'Terms of use for the free browser-based tools on anything2anything.',
          content: pageMain('Terms of use', 'Terms for using the A2A browser-based utilities.', '<section><h2>Use of tools</h2><p>Tools are provided as-is. Keep backups of important source files and verify outputs before relying on them.</p></section>'),
        },
        makeUtilityPage('/recent', 'Recently used tools', 'Your recent tool history is stored in this browser.'),
        makeUtilityPage('/favorites', 'Favorite tools', 'Your saved tools are stored in this browser.'),
        makeUtilityPage('/settings', 'Settings', 'Manage local preferences and browser storage for anything2anything.'),
        makeUtilityPage('/contact', 'Contact and tool requests', 'Send tool feedback and feature requests for anything2anything.'),
      ]

      for (const page of pages) {
        const html = updateHead(template, page)
        const relativePath = page.path === '/' ? 'index.html' : `${page.path.slice(1)}/index.html`
        const destination = resolve(outDir, relativePath)
        await mkdir(dirname(destination), { recursive: true })
        await writeFile(destination, html, 'utf8')
      }

      console.info(`[a2a-seo-prerender] Generated ${pages.length} static HTML pages (${TOOL_CATALOG.length} tools).`)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), seoPrerenderPlugin()],
  optimizeDeps: {
    include: ['pdfjs-dist'],
  },
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('pdf-lib') || id.includes('pdfjs-dist')) return 'pdf';
          if (id.includes('jszip')) return 'archive';
          if (id.includes('qrcode') || id.includes('jsqr') || id.includes('jsbarcode')) return 'qr';
          if (id.includes('marked') || id.includes('dompurify') || id.includes('js-yaml')) return 'text';
          return undefined;
        },
      },
    },
  },
})
