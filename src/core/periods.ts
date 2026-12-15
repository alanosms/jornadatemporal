import { Temporal } from './temporal';
import { makeSpan, type Span } from './span';

export type Period = 'day' | 'week' | 'month' | 'year';
export const PERIODS: readonly Period[] = ['day', 'week', 'month', 'year'];

/** ISO weekday the week begins on: 1 = Monday … 7 = Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/**
 * First instant of a calendar date in a time zone. Usually 00:00, but in
 * zones whose DST transition skips midnight the day starts at 01:00.
 */
export function startOfDate(date: Temporal.PlainDate, timeZone: string): Temporal.ZonedDateTime {
  return date.toZonedDateTime({ timeZone });
}

/** Offset in days from the configured first weekday to `date`. */
export function weekOffset(date: Temporal.PlainDate, weekStart: Weekday): number {
  return (date.dayOfWeek - weekStart + 7) % 7;
}

/**
 * The calendar span (day, week, month or year) that contains `now`, in
 * `now`'s own time zone. Boundaries are computed with calendar arithmetic
 * on dates, never by adding fixed hours, so DST and leap years are exact.
 */
export function periodSpan(period: Period, now: Temporal.ZonedDateTime, weekStart: Weekday = 1): Span {
  const date = now.toPlainDate();
  const tz = now.timeZoneId;

  let first: Temporal.PlainDate;
  let next: Temporal.PlainDate;
  switch (period) {
    case 'day':
      first = date;
      next = date.add({ days: 1 });
      break;
    case 'week':
      first = date.subtract({ days: weekOffset(date, weekStart) });
      next = first.add({ days: 7 });
      break;
    case 'month':
      first = date.with({ day: 1 });
      next = first.add({ months: 1 });
      break;
    case 'year':
      first = date.with({ month: 1, day: 1 });
      next = first.add({ years: 1 });
      break;
  }
  return makeSpan(startOfDate(first, tz), startOfDate(next, tz));
}

export interface YearCalendar {
  readonly year: number;
  readonly daysInYear: number;
  /** 1-based ordinal of today. */
  readonly dayOfYear: number;
  /** Whole days already behind us (today excluded). */
  readonly daysElapsed: number;
  /** Whole days still ahead (today excluded). */
  readonly daysRemaining: number;
  readonly firstDay: Temporal.PlainDate;
}

export function yearCalendar(date: Temporal.PlainDate): YearCalendar {
  return {
    year: date.year,
    daysInYear: date.daysInYear,
    dayOfYear: date.dayOfYear,
    daysElapsed: date.dayOfYear - 1,
    daysRemaining: date.daysInYear - date.dayOfYear,
    firstDay: date.with({ month: 1, day: 1 }),
  };
}
