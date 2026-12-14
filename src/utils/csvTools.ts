export interface ParsedCsvRow {
  line: number;
  cells: string[];
}

export interface CsvRowMismatch {
  line: number;
  expected: number;
  actual: number;
  kind: 'extra' | 'short';
}

export interface CsvHeaderResolution {
  resolvedHeaders: string[];
  duplicateRenames: Array<{ original: string; renamedTo: string[] }>;
  extraColumnsAdded: string[];
  mismatches: CsvRowMismatch[];
}

export function parseDelimitedWithLines(text: string, delimiter: string): ParsedCsvRow[] {
  const rows: ParsedCsvRow[] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  let line = 1;
  let rowStartLine = 1;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        if (ch === '\r' && next === '\n') {
          cell += '\r\n';
          line += 1;
          i += 1;
        } else {
          if (ch === '\n' || ch === '\r') line += 1;
          cell += ch;
        }
      }
    } else if (ch === '"' && cell === '') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push({ line: rowStartLine, cells: row });
      row = [];
      cell = '';
      line += 1;
      rowStartLine = line;
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push({ line: rowStartLine, cells: row });
      row = [];
      cell = '';
      line += 1;
      rowStartLine = line;
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push({ line: rowStartLine, cells: row });
  }
  return rows.filter((r) => !(r.cells.length === 1 && r.cells[0] === ''));
}

export function resolveCsvStructure(
  headers: string[],
  bodyRows: ParsedCsvRow[]
): CsvHeaderResolution {
  const baseNames = headers.map((h, i) => (h !== '' ? h : `col_${i + 1}`));
  const counts = new Map<string, number>();
  for (const name of baseNames) {
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }

  // Reserve all non-duplicated names first so auto-suffixed names never collide with e.g. an existing "price_2"
  const used = new Set<string>();
  for (const [name, c] of counts.entries()) {
    if (c === 1) used.add(name);
  }

  const dupCounter = new Map<string, number>();
  const renamesMap = new Map<string, string[]>();
  const resolvedHeaders = baseNames.map((name) => {
    if ((counts.get(name) ?? 0) === 1) {
      return name;
    }
    let idx = dupCounter.get(name) ?? 1;
    let candidate = `${name}_${idx}`;
    while (used.has(candidate)) {
      idx += 1;
      candidate = `${name}_${idx}`;
    }
    dupCounter.set(name, idx + 1);
    used.add(candidate);
    const list = renamesMap.get(name) ?? [];
    list.push(candidate);
    renamesMap.set(name, list);
    return candidate;
  });

  const duplicateRenames = Array.from(renamesMap.entries()).map(([original, renamedTo]) => ({
    original,
    renamedTo,
  }));

  const mismatches: CsvRowMismatch[] = [];
  let maxCols = resolvedHeaders.length;
  for (const row of bodyRows) {
    if (row.cells.length > resolvedHeaders.length) {
      mismatches.push({
        line: row.line,
        expected: resolvedHeaders.length,
        actual: row.cells.length,
        kind: 'extra',
      });
      if (row.cells.length > maxCols) maxCols = row.cells.length;
    } else if (row.cells.length < resolvedHeaders.length) {
      mismatches.push({
        line: row.line,
        expected: resolvedHeaders.length,
        actual: row.cells.length,
        kind: 'short',
      });
    }
  }

  const extraColumnsAdded: string[] = [];
  if (maxCols > resolvedHeaders.length) {
    let extraIdx = 1;
    while (resolvedHeaders.length < maxCols) {
      let candidate = `extra_${extraIdx}`;
      while (used.has(candidate)) {
        extraIdx += 1;
        candidate = `extra_${extraIdx}`;
      }
      extraIdx += 1;
      used.add(candidate);
      resolvedHeaders.push(candidate);
      extraColumnsAdded.push(candidate);
    }
  }

  return { resolvedHeaders, duplicateRenames, extraColumnsAdded, mismatches };
}

export function rowsToJsonObjects(
  resolvedHeaders: string[],
  rows: string[][]
): Array<Record<string, string>> {
  return rows.map((row) => {
    const obj: Record<string, string> = {};
    for (let i = 0; i < resolvedHeaders.length; i += 1) {
      Object.defineProperty(obj, resolvedHeaders[i], {
        value: row[i] ?? '',
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    return obj;
  });
}
