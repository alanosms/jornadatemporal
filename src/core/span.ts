import { Temporal } from './temporal';

/**
 * A span is the single primitive of the app: a day, a week, a year, a life
 * and a countdown are all just a start and an end.
 */
export interface Span {
  readonly start: Temporal.ZonedDateTime;
  readonly end: Temporal.ZonedDateTime;
}

export type SpanStatus = 'upcoming' | 'active' | 'complete';

export interface Progress {
  /** Exact length of the span in milliseconds (a DST day is 23 h or 25 h). */
  readonly totalMs: number;
  readonly elapsedMs: number;
  readonly remainingMs: number;
  /** Elapsed fraction, clamped to [0, 1]. */
  readonly ratio: number;
  readonly status: SpanStatus;
}

export function makeSpan(start: Temporal.ZonedDateTime, end: Temporal.ZonedDateTime): Span {
  if (Temporal.Instant.compare(start.toInstant(), end.toInstant()) > 0) {
    throw new RangeError('A span must not end before it starts.');
  }
  return { start, end };
}

export function progress(span: Span, now: Temporal.Instant): Progress {
  const start = span.start.epochMilliseconds;
  const end = span.end.epochMilliseconds;
  const t = now.epochMilliseconds;
  const totalMs = end - start;

  const status: SpanStatus = t < start ? 'upcoming' : t >= end ? 'complete' : 'active';
  const elapsedMs = Math.min(Math.max(t - start, 0), totalMs);
  const ratio = totalMs === 0 ? (status === 'complete' ? 1 : 0) : elapsedMs / totalMs;

  return { totalMs, elapsedMs, remainingMs: totalMs - elapsedMs, ratio, status };
}
