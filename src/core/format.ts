import { Temporal } from './temporal';

/**
 * Percentage with a fixed number of decimals, truncated rather than rounded:
 * 99.9996 % must read "99.99", never "100.00", until the span is really over.
 */
export function formatPercent(ratio: number, decimals = 2): string {
  const clamped = Math.min(Math.max(ratio, 0), 1);
  const scale = 10 ** decimals;
  // The epsilon absorbs binary floating-point error (0.29 * 100 = 28.999…).
  const truncated = Math.floor(clamped * 100 * scale + 1e-7) / scale;
  return truncated.toFixed(decimals);
}

const UNITS = [
  ['years', 'y'],
  ['months', 'mo'],
  ['days', 'd'],
  ['hours', 'h'],
  ['minutes', 'm'],
] as const;

/**
 * Compact calendar-aware distance between two moments, showing the two most
 * significant units: "1y 3mo", "16d 7h", "7h 12m", "12m", "<1m".
 */
export function formatDistance(from: Temporal.ZonedDateTime, to: Temporal.ZonedDateTime): string {
  const [a, b] = Temporal.ZonedDateTime.compare(from, to) <= 0 ? [from, to] : [to, from];
  const d = a.until(b, { largestUnit: 'years', smallestUnit: 'minutes', roundingMode: 'trunc' });
  const parts = UNITS.filter(([unit]) => d[unit] > 0)
    .slice(0, 2)
    .map(([unit, suffix]) => `${d[unit]}${suffix}`);
  return parts.length > 0 ? parts.join(' ') : '<1m';
}

const UNIT_WORDS: Record<(typeof UNITS)[number][1], [string, string]> = {
  y: ['year', 'years'],
  mo: ['month', 'months'],
  d: ['day', 'days'],
  h: ['hour', 'hours'],
  m: ['minute', 'minutes'],
};

/** Screen-reader friendly version of `formatDistance`: "16 days 7 hours". */
export function spellDistance(compact: string): string {
  if (compact === '<1m') return 'less than a minute';
  return compact
    .split(' ')
    .map((part) => {
      const match = /^(\d+)(y|mo|d|h|m)$/.exec(part);
      if (!match) return part;
      const n = Number(match[1]);
      const [one, many] = UNIT_WORDS[match[2] as keyof typeof UNIT_WORDS];
      return `${n} ${n === 1 ? one : many}`;
    })
    .join(' ');
}
