import { describe, expect, it } from 'vitest';
import {
  Temporal,
  ageInYears,
  draftToSpan,
  formatDistance,
  formatPercent,
  lifeInWeeks,
  makeSpan,
  parseSpanParams,
  periodSpan,
  progress,
  spellDistance,
  toSpanParams,
  validateDraft,
  yearCalendar,
} from './index';

const zdt = (iso: string, tz = 'UTC') => Temporal.PlainDateTime.from(iso).toZonedDateTime(tz);
const date = (iso: string) => Temporal.PlainDate.from(iso);
const hours = (ms: number) => ms / 3_600_000;

describe('progress', () => {
  const span = makeSpan(zdt('2026-01-01T00:00'), zdt('2026-01-02T00:00'));

  it('is halfway at noon', () => {
    const p = progress(span, zdt('2026-01-01T12:00').toInstant());
    expect(p.ratio).toBe(0.5);
    expect(p.status).toBe('active');
    expect(hours(p.remainingMs)).toBe(12);
  });

  it('clamps before the start and after the end', () => {
    const before = progress(span, zdt('2025-12-31T23:00').toInstant());
    const after = progress(span, zdt('2026-01-03T00:00').toInstant());
    expect([before.ratio, before.status, before.elapsedMs]).toEqual([0, 'upcoming', 0]);
    expect([after.ratio, after.status, after.remainingMs]).toEqual([1, 'complete', 0]);
  });

  it('treats the end instant as complete (half-open interval)', () => {
    expect(progress(span, span.end.toInstant()).status).toBe('complete');
    expect(progress(span, span.start.toInstant()).status).toBe('active');
  });

  it('handles zero-length spans without dividing by zero', () => {
    const point = makeSpan(zdt('2026-06-01T00:00'), zdt('2026-06-01T00:00'));
    expect(progress(point, zdt('2026-05-31T00:00').toInstant()).ratio).toBe(0);
    expect(progress(point, zdt('2026-06-01T00:00').toInstant()).ratio).toBe(1);
  });

  it('rejects spans that end before they start', () => {
    expect(() => makeSpan(zdt('2026-02-01T00:00'), zdt('2026-01-01T00:00'))).toThrow(RangeError);
  });
});

describe('periodSpan', () => {
  it('fixes the original prototype bug: the week is measured against itself', () => {
    // Wednesday 12:00 with Monday weeks: 2.5 of 7 days.
    const now = zdt('2026-12-16T12:00');
    const p = progress(periodSpan('week', now, 1), now.toInstant());
    expect(p.ratio).toBeCloseTo(2.5 / 7, 12);
  });

  it('supports Sunday-first weeks', () => {
    const span = periodSpan('week', zdt('2026-12-16T12:00'), 7);
    expect(span.start.toPlainDate().toString()).toBe('2026-12-13');
    expect(span.end.toPlainDate().toString()).toBe('2026-12-20');
  });

  it('lets a week straddle the new year', () => {
    const span = periodSpan('week', zdt('2027-01-01T09:00'), 1);
    expect(span.start.toPlainDate().toString()).toBe('2026-12-28');
    expect(span.end.toPlainDate().toString()).toBe('2027-01-04');
  });

  it('rolls December over into next January (the prototype went negative)', () => {
    const span = periodSpan('month', zdt('2026-12-15T00:00'));
    expect(span.end.toPlainDate().toString()).toBe('2027-01-01');
    expect(hours(span.end.epochMilliseconds - span.start.epochMilliseconds)).toBe(31 * 24);
  });

  it('knows leap Februaries and leap years', () => {
    const feb = periodSpan('month', zdt('2028-02-10T00:00'));
    expect(feb.end.toPlainDate().toString()).toBe('2028-03-01');
    const year = periodSpan('year', zdt('2028-07-01T00:00'));
    expect(hours(year.end.epochMilliseconds - year.start.epochMilliseconds)).toBe(366 * 24);
    const common = periodSpan('year', zdt('2026-07-01T00:00'));
    expect(hours(common.end.epochMilliseconds - common.start.epochMilliseconds)).toBe(365 * 24);
  });

  it('is exact at the last second of the year and the first of the next', () => {
    const last = zdt('2026-12-31T23:59:59');
    expect(formatPercent(progress(periodSpan('year', last), last.toInstant()).ratio, 2)).toBe('99.99');
    const first = zdt('2027-01-01T00:00');
    const p = progress(periodSpan('year', first), first.toInstant());
    expect(p.ratio).toBe(0);
    expect(periodSpan('year', first).start.year).toBe(2027);
  });

  describe('daylight saving time', () => {
    it('spring-forward day in Dublin lasts 23 hours', () => {
      const span = periodSpan('day', zdt('2026-03-29T12:00', 'Europe/Dublin'));
      expect(hours(span.end.epochMilliseconds - span.start.epochMilliseconds)).toBe(23);
    });

    it('fall-back day in Dublin lasts 25 hours, so noon is not 50%', () => {
      const noon = zdt('2026-10-25T12:00', 'Europe/Dublin');
      const span = periodSpan('day', noon);
      expect(hours(span.end.epochMilliseconds - span.start.epochMilliseconds)).toBe(25);
      expect(progress(span, noon.toInstant()).ratio).toBeCloseTo(13 / 25, 12);
    });

    it('New York DST week is 167 hours long', () => {
      const span = periodSpan('week', zdt('2026-03-05T08:00', 'America/New_York'), 1);
      expect(hours(span.end.epochMilliseconds - span.start.epochMilliseconds)).toBe(167);
    });

    it('starts the day at 01:00 where DST skipped midnight (São Paulo, 2018)', () => {
      const span = periodSpan('day', zdt('2018-11-04T10:00', 'America/Sao_Paulo'));
      expect(span.start.hour).toBe(1);
      expect(hours(span.end.epochMilliseconds - span.start.epochMilliseconds)).toBe(23);
    });
  });

  it('computes boundaries in the given time zone', () => {
    const instant = Temporal.Instant.from('2026-12-31T23:30:00Z');
    const dublin = periodSpan('year', instant.toZonedDateTimeISO('Europe/Dublin'));
    const tokyo = periodSpan('year', instant.toZonedDateTimeISO('Asia/Tokyo'));
    expect(dublin.start.year).toBe(2026);
    expect(tokyo.start.year).toBe(2027);
  });
});

describe('yearCalendar', () => {
  it('counts days around today', () => {
    expect(yearCalendar(date('2026-12-15'))).toMatchObject({
      daysInYear: 365,
      dayOfYear: 349,
      daysElapsed: 348,
      daysRemaining: 16,
    });
  });

  it('handles 29 February and 31 December of a leap year', () => {
    expect(yearCalendar(date('2028-02-29')).dayOfYear).toBe(60);
    expect(yearCalendar(date('2028-12-31'))).toMatchObject({ dayOfYear: 366, daysRemaining: 0 });
  });
});

describe('life in weeks', () => {
  it('starts each row on a birthday', () => {
    const life = lifeInWeeks(date('1990-06-15'), date('2026-06-15'), 90);
    expect(life).toMatchObject({ age: 36, weekOfAge: 0, livedWeeks: 36 * 52, totalWeeks: 90 * 52 });
  });

  it('caps the 52nd week to absorb the extra day', () => {
    const life = lifeInWeeks(date('1990-06-15'), date('2026-06-14'), 90);
    expect(life).toMatchObject({ age: 35, weekOfAge: 51 });
  });

  it('gives 29 February birthdays a birthday on 28 February in common years', () => {
    expect(ageInYears(date('2000-02-29'), date('2001-02-27'))).toBe(0);
    expect(ageInYears(date('2000-02-29'), date('2001-02-28'))).toBe(1);
    expect(ageInYears(date('2000-02-29'), date('2004-02-29'))).toBe(4);
  });

  it('handles dates before birth and beyond the lifespan', () => {
    expect(lifeInWeeks(date('2030-01-01'), date('2026-01-01')).livedWeeks).toBe(0);
    const old = lifeInWeeks(date('1900-01-01'), date('2026-01-01'), 90);
    expect(old.ratio).toBe(1);
    expect(old.livedWeeks).toBe(old.totalWeeks);
  });
});

describe('formatting', () => {
  it('truncates instead of rounding', () => {
    expect(formatPercent(0.999999, 2)).toBe('99.99');
    expect(formatPercent(0.29, 2)).toBe('29.00');
    expect(formatPercent(1, 2)).toBe('100.00');
    expect(formatPercent(0.123456789, 5)).toBe('12.34567');
    expect(formatPercent(-1, 1)).toBe('0.0');
  });

  it('shows the two most significant units', () => {
    const a = zdt('2026-12-15T16:48');
    expect(formatDistance(a, zdt('2027-01-01T00:00'))).toBe('16d 7h');
    expect(formatDistance(a, zdt('2026-12-15T23:00'))).toBe('6h 12m');
    expect(formatDistance(a, zdt('2028-03-20T00:00'))).toBe('1y 3mo');
    expect(formatDistance(a, a)).toBe('<1m');
    expect(formatDistance(zdt('2027-01-01T00:00'), a)).toBe('16d 7h');
  });

  it('spells distances out for screen readers', () => {
    expect(spellDistance('16d 1h')).toBe('16 days 1 hour');
    expect(spellDistance('1y 3mo')).toBe('1 year 3 months');
    expect(spellDistance('<1m')).toBe('less than a minute');
  });
});

describe('shareable span links', () => {
  it('round-trips through URL parameters', () => {
    const draft = { label: 'Lisbon trip', start: '2026-12-01', end: '2027-02-14T09:30', timeZone: 'Europe/Lisbon' };
    const parsed = parseSpanParams(new URLSearchParams(toSpanParams(draft).toString()));
    expect(parsed).toEqual({ ok: true, draft });
  });

  it('ignores URLs without a span', () => {
    expect(parseSpanParams(new URLSearchParams('utm_source=x'))).toBeNull();
  });

  it('rejects invalid input with a human message', () => {
    const base = { label: 'x', start: '2026-01-01', end: '2026-02-01' };
    expect(validateDraft({ ...base, label: '  ' }).ok).toBe(false);
    expect(validateDraft({ ...base, end: '2026-02-30' })).toEqual({ ok: false, error: 'The end date is not valid.' });
    expect(validateDraft({ ...base, end: '2025-12-31' }).ok).toBe(false);
    expect(validateDraft({ ...base, start: '2026-01-01T10:00+01:00' }).ok).toBe(false);
    expect(validateDraft({ ...base, timeZone: 'Mars/Olympus' }).ok).toBe(false);
  });

  it('reads unpinned spans in the viewer time zone', () => {
    const draft = { label: 'NYE', start: '2026-12-01', end: '2027-01-01' };
    expect(draftToSpan(draft, 'Asia/Tokyo').end.timeZoneId).toBe('Asia/Tokyo');
    expect(draftToSpan({ ...draft, timeZone: 'UTC' }, 'Asia/Tokyo').end.timeZoneId).toBe('UTC');
  });
});
