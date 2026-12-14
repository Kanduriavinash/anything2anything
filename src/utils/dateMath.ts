export interface DateDiffResult {
  ok: true;
  days: number;
  weeks: number;
  remainderDays: number;
  weekdays: number;
  months: number;
  monthRemainderDays: number;
}

export type DateDiffOutcome =
  | DateDiffResult
  | { ok: false; message: string };

export function parseStrictIsoDate(value: string): Date | null {
  const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== mo - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function computeDateDiff(startStr: string, endStr: string): DateDiffOutcome {
  const d1 = parseStrictIsoDate(startStr);
  const d2 = parseStrictIsoDate(endStr);
  if (!d1 || !d2) {
    return {
      ok: false,
      message: !d1 && !d2
        ? 'Enter both a start date and an end date.'
        : !d1
          ? 'Enter a valid start date.'
          : 'Enter a valid end date.',
    };
  }

  const [start, end] = d1.getTime() <= d2.getTime() ? [d1, d2] : [d2, d1];
  const days = Math.round((end.getTime() - start.getTime()) / 86400000);
  const weeks = Math.floor(days / 7);
  const remainderDays = days % 7;

  // Count Monday–Friday business days in [start, end)
  let weekdays = 0;
  const cur = new Date(start.getTime());
  while (cur.getTime() < end.getTime()) {
    const dow = cur.getUTCDay();
    if (dow !== 0 && dow !== 6) weekdays += 1;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }

  // Exact calendar months + leftover days
  let months =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    (end.getUTCMonth() - start.getUTCMonth());
  let anchor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months, start.getUTCDate()));
  if (anchor.getTime() > end.getTime()) {
    months -= 1;
    anchor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months, start.getUTCDate()));
  }
  // Handle end-of-month clamping cleanly
  if (anchor.getUTCDate() > start.getUTCDate()) {
    anchor = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 0));
  }
  const monthRemainderDays = Math.max(0, Math.round((end.getTime() - anchor.getTime()) / 86400000));

  return {
    ok: true,
    days,
    weeks,
    remainderDays,
    weekdays,
    months,
    monthRemainderDays,
  };
}

export function computeAgeYears(birthStr: string, now: Date = new Date()): number | null {
  const b = parseStrictIsoDate(birthStr);
  if (!b) return null;
  let years = now.getUTCFullYear() - b.getUTCFullYear();
  const mDiff = now.getUTCMonth() - b.getUTCMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getUTCDate() < b.getUTCDate())) {
    years -= 1;
  }
  return years >= 0 ? years : null;
}
