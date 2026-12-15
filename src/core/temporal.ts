import { Temporal as Polyfill } from 'temporal-polyfill';

/**
 * Temporal is native in Chrome 144+ and Firefox 139+, but not yet in Safari.
 * Use the engine's implementation when it exists and fall back to the
 * spec-compliant polyfill otherwise. Both follow the same specification, so
 * the rest of the codebase only ever sees one API.
 */
const native = (globalThis as { Temporal?: typeof Polyfill }).Temporal;

export const Temporal: typeof Polyfill = native ?? Polyfill;
export declare namespace Temporal {
  export type Instant = Polyfill.Instant;
  export type ZonedDateTime = Polyfill.ZonedDateTime;
  export type PlainDate = Polyfill.PlainDate;
  export type PlainDateTime = Polyfill.PlainDateTime;
  export type Duration = Polyfill.Duration;
}
