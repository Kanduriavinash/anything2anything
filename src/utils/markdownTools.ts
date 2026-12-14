export interface MarkdownHeading {
  level: number;
  text: string;
  id: string;
}

export function slugifyHeading(rawText: string): string {
  const plain = rawText
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[*_~]+/g, '')
    .trim()
    .toLowerCase();
  const slug = plain
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'section';
}

export function createSlugger() {
  const seen = new Map<string, number>();
  return (rawText: string): string => {
    const base = slugifyHeading(rawText);
    const count = seen.get(base) ?? 0;
    if (count === 0) {
      seen.set(base, 1);
      return base;
    }
    let next = count;
    let candidate = `${base}-${next}`;
    while (seen.has(candidate)) {
      next += 1;
      candidate = `${base}-${next}`;
    }
    seen.set(base, next + 1);
    seen.set(candidate, 1);
    return candidate;
  };
}

/**
 * Extracts ATX Markdown headings while ignoring fenced code blocks (``` or ~~~)
 * and generating unique, preview-matching slug IDs.
 */
export function extractMarkdownHeadings(markdown: string): MarkdownHeading[] {
  const lines = markdown.split(/\r?\n/);
  const headings: MarkdownHeading[] = [];
  const nextSlug = createSlugger();

  let fenceChar: string | null = null;
  let fenceLen = 0;

  for (const line of lines) {
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!fenceChar) {
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (marker[0] === fenceChar && marker.length >= fenceLen && /^\s*$/.test(line.slice(fenceMatch[0].length))) {
        fenceChar = null;
        fenceLen = 0;
      }
      continue;
    }
    if (fenceChar) continue;

    const headingMatch = line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*$/);
    if (!headingMatch) continue;
    const level = headingMatch[1].length;
    const cleaned = headingMatch[2].replace(/\s+#+\s*$/, '').trim();
    if (!cleaned) continue;
    headings.push({ level, text: cleaned, id: nextSlug(cleaned) });
  }

  return headings;
}

export function buildMarkdownToc(headings: MarkdownHeading[]): string {
  if (headings.length === 0) return '';
  const minLevel = Math.min(...headings.map((h) => h.level));
  return headings
    .map((h) => `${'  '.repeat(Math.max(0, h.level - minLevel))}- [${h.text}](#${h.id})`)
    .join('\n');
}
