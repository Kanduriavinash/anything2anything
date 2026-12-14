export interface JsonLintReport {
  duplicateKeys: Array<{ key: string; path: string }>;
  unsafeIntegers: string[];
}

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE = BigInt(Number.MIN_SAFE_INTEGER);

function checkUnsafeIntegerToken(raw: string): boolean {
  // Only pure integer tokens can exceed MAX_SAFE_INTEGER without decimal/exponent notation
  if (!/^-?\d+$/.test(raw)) return false;
  try {
    const n = BigInt(raw);
    return n > MAX_SAFE || n < MIN_SAFE;
  } catch {
    return true;
  }
}

/**
 * Single-pass JSON scanner that strips insignificant whitespace (or pretty-prints)
 * WITHOUT parsing numbers through IEEE-754 float or dropping duplicate object keys.
 * Assumes input has already been verified syntactically valid via JSON.parse().
 */
export function scanJsonTokens(src: string): {
  minified: string;
  report: JsonLintReport;
} {
  const out: string[] = [];
  const duplicateKeys: Array<{ key: string; path: string }> = [];
  const unsafeIntegers: string[] = [];

  type Frame = { type: 'object'; keys: Set<string>; expectingKey: boolean; lastKey: string } | { type: 'array' };
  const stack: Frame[] = [];

  const currentPath = (): string => {
    const parts: string[] = ['$'];
    for (const f of stack) {
      if (f.type === 'object' && f.lastKey) parts.push(JSON.stringify(f.lastKey));
      else if (f.type === 'array') parts.push('[*]');
    }
    return parts.join('.');
  };

  let i = 0;
  const len = src.length;
  while (i < len) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i += 1;
      continue;
    }

    if (ch === '"') {
      let j = i + 1;
      while (j < len) {
        if (src[j] === '\\') {
          j += 2;
        } else if (src[j] === '"') {
          j += 1;
          break;
        } else {
          j += 1;
        }
      }
      const token = src.slice(i, j);
      const top = stack[stack.length - 1];
      if (top && top.type === 'object' && top.expectingKey) {
        let keyName: string;
        try {
          keyName = JSON.parse(token) as string;
        } catch {
          keyName = token.slice(1, -1);
        }
        if (top.keys.has(keyName)) {
          duplicateKeys.push({ key: keyName, path: currentPath() });
        } else {
          top.keys.add(keyName);
        }
        top.lastKey = keyName;
        top.expectingKey = false;
      }
      out.push(token);
      i = j;
      continue;
    }

    if (ch === '{') {
      stack.push({ type: 'object', keys: new Set(), expectingKey: true, lastKey: '' });
      out.push(ch);
      i += 1;
      continue;
    }
    if (ch === '}') {
      stack.pop();
      out.push(ch);
      i += 1;
      continue;
    }
    if (ch === '[') {
      stack.push({ type: 'array' });
      out.push(ch);
      i += 1;
      continue;
    }
    if (ch === ']') {
      stack.pop();
      out.push(ch);
      i += 1;
      continue;
    }
    if (ch === ',') {
      const top = stack[stack.length - 1];
      if (top && top.type === 'object') {
        top.expectingKey = true;
        top.lastKey = '';
      }
      out.push(ch);
      i += 1;
      continue;
    }
    if (ch === ':') {
      out.push(ch);
      i += 1;
      continue;
    }

    // Number, boolean, or null literal
    let j = i;
    while (j < len && !' \t\n\r{}[],:"'.includes(src[j])) {
      j += 1;
    }
    const literal = src.slice(i, j);
    if (checkUnsafeIntegerToken(literal)) {
      unsafeIntegers.push(literal);
    }
    out.push(literal);
    i = j;
  }

  return { minified: out.join(''), report: { duplicateKeys, unsafeIntegers } };
}

/**
 * Pretty-prints valid JSON while keeping original numeric tokens and duplicate keys intact.
 */
export function prettyPrintJsonPreserveTokens(src: string, indent: string | number): string {
  const step = typeof indent === 'number' ? ' '.repeat(indent) : indent;
  if (!step) return scanJsonTokens(src).minified;

  const { minified } = scanJsonTokens(src);
  const lines: string[] = [];
  let depth = 0;
  let i = 0;
  let inStr = false;
  let buf = '';

  const pushIndent = () => step.repeat(depth);

  while (i < minified.length) {
    const ch = minified[i];
    if (inStr) {
      buf += ch;
      if (ch === '\\') {
        buf += minified[i + 1] ?? '';
        i += 2;
        continue;
      }
      if (ch === '"') inStr = false;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      buf += ch;
      i += 1;
      continue;
    }
    if (ch === '{' || ch === '[') {
      const next = minified[i + 1];
      if ((ch === '{' && next === '}') || (ch === '[' && next === ']')) {
        buf += ch + next;
        i += 2;
        continue;
      }
      lines.push(buf + ch);
      depth += 1;
      buf = pushIndent();
      i += 1;
      continue;
    }
    if (ch === '}' || ch === ']') {
      lines.push(buf);
      depth = Math.max(0, depth - 1);
      buf = pushIndent() + ch;
      i += 1;
      continue;
    }
    if (ch === ',') {
      lines.push(buf + ',');
      buf = pushIndent();
      i += 1;
      continue;
    }
    if (ch === ':') {
      buf += ': ';
      i += 1;
      continue;
    }
    buf += ch;
    i += 1;
  }
  if (buf) lines.push(buf);
  return lines.join('\n');
}

function escapeSegment(seg: string): string {
  return seg.replace(/\\/g, '\\\\').replace(/\./g, '\\.');
}

function splitEscapedPath(path: string): string[] {
  const parts: string[] = [];
  let cur = '';
  for (let i = 0; i < path.length; i += 1) {
    const ch = path[i];
    if (ch === '\\' && i + 1 < path.length) {
      cur += path[i + 1];
      i += 1;
    } else if (ch === '.') {
      parts.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  parts.push(cur);
  return parts;
}

function setOwnProp(obj: Record<string, unknown>, key: string, val: unknown): void {
  Object.defineProperty(obj, key, {
    value: val,
    enumerable: true,
    writable: true,
    configurable: true,
  });
}

export function flattenObjectSafe(
  val: unknown,
  prefix = '',
  out: Record<string, unknown> = {},
  origins = new Map<string, string>()
): { ok: true; data: Record<string, unknown> } | { ok: false; error: string } {
  if (val && typeof val === 'object' && !Array.isArray(val)) {
    const entries = Object.entries(val as Record<string, unknown>);
    if (entries.length === 0) {
      if (prefix) {
        if (Object.prototype.hasOwnProperty.call(out, prefix)) {
          return {
            ok: false,
            error: `Flatten conflict on key "${prefix}" between ${origins.get(prefix) ?? prefix} and ${prefix}`,
          };
        }
        setOwnProp(out, prefix, {});
        origins.set(prefix, prefix);
      }
      return { ok: true, data: out };
    }
    for (const [k, v] of entries) {
      const escaped = escapeSegment(k);
      const nextKey = prefix ? `${prefix}.${escaped}` : escaped;
      const originLabel = prefix ? `${prefix} -> ${JSON.stringify(k)}` : JSON.stringify(k);
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const sub = flattenObjectSafe(v, nextKey, out, origins);
        if (!sub.ok) return sub;
      } else {
        if (Object.prototype.hasOwnProperty.call(out, nextKey)) {
          return {
            ok: false,
            error: `Flatten conflict on key "${nextKey}" between ${origins.get(nextKey) ?? nextKey} and ${originLabel}`,
          };
        }
        setOwnProp(out, nextKey, v);
        origins.set(nextKey, originLabel);
      }
    }
  } else {
    const target = prefix || 'value';
    if (Object.prototype.hasOwnProperty.call(out, target)) {
      return { ok: false, error: `Flatten conflict on key "${target}"` };
    }
    setOwnProp(out, target, val);
  }
  return { ok: true, data: out };
}

export function unflattenObjectSafe(obj: Record<string, unknown>): Record<string, unknown> {
  const res: Record<string, unknown> = {};
  for (const [flatKey, val] of Object.entries(obj)) {
    const parts = splitEscapedPath(flatKey);
    let cur = res;
    for (let i = 0; i < parts.length - 1; i += 1) {
      const p = parts[i];
      const existing = Object.prototype.hasOwnProperty.call(cur, p) ? cur[p] : undefined;
      if (!existing || typeof existing !== 'object' || Array.isArray(existing)) {
        setOwnProp(cur, p, {});
      }
      cur = cur[p] as Record<string, unknown>;
    }
    const last = parts[parts.length - 1];
    setOwnProp(cur, last, val);
  }
  return res;
}
