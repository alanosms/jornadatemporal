import { Temporal } from './temporal';

/** A life calendar row is one year of age split into 52 weeks. */
export const WEEKS_PER_YEAR = 52;
export const DEFAULT_LIFESPAN_YEARS = 90;

export interface LifeInWeeks {
  readonly totalWeeks: number;
  /** Weeks fully lived; also the index of the current week on the grid. */
  readonly livedWeeks: number;
  /** Completed years of age. */
  readonly age: number;
  /** Week within the current year of age, 0–51. */
  readonly weekOfAge: number;
  readonly ratio: number;
}

/**
 * Completed years of age. Someone born on 29 February has their birthday on
 * 28 February in common years (Temporal's default `constrain` overflow).
 */
export function ageInYears(birth: Temporal.PlainDate, today: Temporal.PlainDate): number {
  if (Temporal.PlainDate.compare(today, birth) < 0) return 0;
  let age = today.year - birth.year;
  if (Temporal.PlainDate.compare(birth.add({ years: age }), today) > 0) age -= 1;
  return age;
}

/**
 * Life-in-weeks in the Life Calendar convention: every year of age is a row
 * of 52 weeks that restarts on each birthday, so rows stay aligned with age.
 * (The 52nd box absorbs the extra 1–2 days of each year.)
 */
export function lifeInWeeks(
  birth: Temporal.PlainDate,
  today: Temporal.PlainDate,
  lifespanYears: number = DEFAULT_LIFESPAN_YEARS,
): LifeInWeeks {
  const years = Math.max(1, Math.floor(lifespanYears));
  const totalWeeks = years * WEEKS_PER_YEAR;

  if (Temporal.PlainDate.compare(today, birth) < 0) {
    return { totalWeeks, livedWeeks: 0, age: 0, weekOfAge: 0, ratio: 0 };
  }

  const age = ageInYears(birth, today);
  if (age >= years) {
    return { totalWeeks, livedWeeks: totalWeeks, age, weekOfAge: WEEKS_PER_YEAR - 1, ratio: 1 };
  }

  const lastBirthday = birth.add({ years: age });
  const daysSince = lastBirthday.until(today, { largestUnit: 'days' }).days;
  const weekOfAge = Math.min(WEEKS_PER_YEAR - 1, Math.floor(daysSince / 7));
  const livedWeeks = age * WEEKS_PER_YEAR + weekOfAge;

  return { totalWeeks, livedWeeks, age, weekOfAge, ratio: livedWeeks / totalWeeks };
}
