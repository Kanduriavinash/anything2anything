/**
 * Zero-eval recursive-descent arithmetic parser for Scientific Calculator.
 * Supports: + - * / % ^ **, unary +/-, parentheses, decimals, scientific notation,
 * constants pi/e (and Math.PI/Math.E), and functions sin/cos/tan/sqrt/abs/log10/log/ceil/floor/round.
 */
type Tok =
  | { type: 'num'; val: number }
  | { type: 'ident'; name: string }
  | { type: 'op'; op: string }
  | { type: 'lp' }
  | { type: 'rp' }
  | { type: 'comma' };

const FUNCS: Record<string, (x: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  sqrt: Math.sqrt,
  abs: Math.abs,
  log10: Math.log10,
  log: Math.log,
  ceil: Math.ceil,
  floor: Math.floor,
  round: Math.round,
};

function tokenize(input: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      const m = input.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
      if (!m) throw new Error('Invalid number');
      toks.push({ type: 'num', val: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      const m = input.slice(i).match(/^[a-zA-Z_][a-zA-Z0-9_.]*/);
      if (!m) throw new Error('Invalid identifier');
      toks.push({ type: 'ident', name: m[0] });
      i += m[0].length;
      continue;
    }
    if (ch === '*' && input[i + 1] === '*') {
      toks.push({ type: 'op', op: '^' });
      i += 2;
      continue;
    }
    if ('+-*/%^'.includes(ch)) {
      toks.push({ type: 'op', op: ch });
      i += 1;
      continue;
    }
    if (ch === '(') {
      toks.push({ type: 'lp' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      toks.push({ type: 'rp' });
      i += 1;
      continue;
    }
    if (ch === ',') {
      toks.push({ type: 'comma' });
      i += 1;
      continue;
    }
    throw new Error(`Unsupported token: ${ch}`);
  }
  return toks;
}

export function safeEvalMath(expr: string): string {
  const trimmed = expr.trim();
  if (!trimmed) return '';
  let toks: Tok[];
  try {
    toks = tokenize(trimmed);
  } catch (err) {
    return err instanceof Error ? err.message : 'Unsupported token';
  }
  let pos = 0;
  const peek = () => toks[pos];
  const consume = () => toks[pos++];

  const parseExpr = (): number => {
    let left = parseTerm();
    while (peek()?.type === 'op' && ((peek() as { type: 'op'; op: string }).op === '+' || (peek() as { type: 'op'; op: string }).op === '-')) {
      const op = (consume() as { type: 'op'; op: string }).op;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parsePower();
    while (
      peek()?.type === 'op' &&
      ['*', '/', '%'].includes((peek() as { type: 'op'; op: string }).op)
    ) {
      const op = (consume() as { type: 'op'; op: string }).op;
      const right = parsePower();
      left = op === '*' ? left * right : op === '/' ? left / right : left % right;
    }
    return left;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    if (peek()?.type === 'op' && (peek() as { type: 'op'; op: string }).op === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number => {
    if (peek()?.type === 'op') {
      const op = (peek() as { type: 'op'; op: string }).op;
      if (op === '+' || op === '-') {
        consume();
        return op === '-' ? -parseUnary() : parseUnary();
      }
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    const t = peek();
    if (!t) throw new Error('Syntax Error');
    if (t.type === 'num') {
      consume();
      return t.val;
    }
    if (t.type === 'lp') {
      consume();
      const v = parseExpr();
      if (peek()?.type !== 'rp') throw new Error('Missing closing parenthesis');
      consume();
      return v;
    }
    if (t.type === 'ident') {
      consume();
      const lower = t.name.toLowerCase();
      const clean = lower.startsWith('math.') ? lower.slice(5) : lower;
      if (clean === 'pi') return Math.PI;
      if (clean === 'e') return Math.E;
      if (Object.prototype.hasOwnProperty.call(FUNCS, clean) && peek()?.type === 'lp') {
        consume();
        const arg = parseExpr();
        if (peek()?.type !== 'rp') throw new Error('Missing closing parenthesis');
        consume();
        return FUNCS[clean](arg);
      }
      throw new Error(`Unsupported token: ${t.name}`);
    }
    throw new Error('Syntax Error');
  };

  try {
    const val = parseExpr();
    if (pos !== toks.length) return 'Syntax Error';
    return String(val);
  } catch (err) {
    return err instanceof Error ? err.message : 'Syntax Error';
  }
}
