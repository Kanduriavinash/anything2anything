import type { CategoryId, ToolDefinition } from '../types/tool';
import { CATALOG_PART_1, type CatalogEntryInternal } from './catalogPart1';
import { CATALOG_PART_2 } from './catalogPart2';

export const RAW_CATALOG: CatalogEntryInternal[] = [...CATALOG_PART_1, ...CATALOG_PART_2];

export const TOOL_CATALOG: ToolDefinition[] = RAW_CATALOG.map(({ alsoIn: _alsoIn, ...tool }) => tool);

export const TOOL_BY_SLUG: Record<string, ToolDefinition> = Object.fromEntries(
  TOOL_CATALOG.map((t) => [t.slug, t])
);

export function getToolsForCategory(category: CategoryId): ToolDefinition[] {
  return RAW_CATALOG.filter(
    (item) => item.category === category || (item.alsoIn?.includes(category) ?? false)
  ).map(({ alsoIn: _alsoIn, ...t }) => t);
}

export function getCategoryCounts(): Record<CategoryId, number> {
  const counts: Record<CategoryId, number> = {
    images: 0,
    pdf: 0,
    data: 0,
    developer: 0,
    text: 0,
    design: 0,
    files: 0,
    utilities: 0,
    business: 0,
    social: 0,
    security: 0,
    media: 0,
  };
  for (const item of RAW_CATALOG) {
    counts[item.category] += 1;
    if (item.alsoIn) {
      for (const extra of item.alsoIn) {
        counts[extra] += 1;
      }
    }
  }
  return counts;
}

export function getRelatedTools(tool: ToolDefinition, limit = 6): ToolDefinition[] {
  const sameSub = TOOL_CATALOG.filter(
    (t) => t.slug !== tool.slug && t.category === tool.category && t.subcategory === tool.subcategory
  );
  const sameCat = TOOL_CATALOG.filter(
    (t) => t.slug !== tool.slug && t.category === tool.category && t.subcategory !== tool.subcategory
  );
  return [...sameSub, ...sameCat].slice(0, limit);
}

export function searchTools(query: string, limit = 24): ToolDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return TOOL_CATALOG.filter((t) => t.featured).slice(0, limit);
  }
  const tokens = q.split(/\s+/).filter(Boolean);
  const scored: Array<{ tool: ToolDefinition; score: number }> = [];

  for (const tool of TOOL_CATALOG) {
    const titleLower = tool.title.toLowerCase();
    const slugLower = tool.slug.toLowerCase();
    const haystack = `${titleLower} ${slugLower} ${tool.category} ${tool.subcategory.toLowerCase()} ${tool.description.toLowerCase()} ${tool.keywords.join(' ')}`;

    if (!tokens.every((tok) => haystack.includes(tok))) continue;

    let score = 0;
    if (titleLower === q || slugLower === q) score += 100;
    else if (titleLower.startsWith(q)) score += 60;
    else if (titleLower.includes(q)) score += 40;
    if (tool.featured) score += 10;
    scored.push({ tool, score });
  }

  scored.sort((a, b) => b.score - a.score || a.tool.title.localeCompare(b.tool.title));
  return scored.slice(0, limit).map((s) => s.tool);
}

export function getDefaultSteps(tool: ToolDefinition): string[] {
  if (tool.steps && tool.steps.length > 0) return tool.steps;
  return [
    `Drop or paste your input into ${tool.title} (or load a sample).`,
    'Adjust the settings until the preview looks right.',
    'Copy or download the result directly to your device.',
  ];
}

export function getDefaultFaqs(tool: ToolDefinition) {
  if (tool.faqs && tool.faqs.length > 0) return tool.faqs;
  return [
    {
      q: `Does ${tool.title} upload my files anywhere?`,
      a: `No. ${tool.title} runs right inside your browser tab, so nothing leaves your device.`,
    },
    {
      q: 'Can I drop a file on the home page first?',
      a: 'Yes. Files dropped on the home page stay temporarily in your browser and load automatically when you open a matching tool.',
    },
  ];
}
