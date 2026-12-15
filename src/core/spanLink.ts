import { Temporal } from './temporal';
import { makeSpan, type Span } from './span';

/**
 * A user-defined span as it is stored and shared. Moments are wall-clock
 * ISO strings ("2026-12-31" or "2026-12-31T18:30"); the optional `timeZone`
 * pins them to a zone, otherwise they are read in the viewer's zone, which is
 * what people usually mean by "New Year's Eve".
 */
export interface SpanDraft {
  readonly label: string;
  readonly start: string;
  readonly end: string;
  readonly timeZone?: string;
}

export type ParseResult =
  | { readonly ok: true; readonly draft: SpanDraft }
  | { readonly ok: false; readonly error: string };

const MAX_LABEL = 80;

function parseMoment(value: string): Temporal.PlainDateTime | null {
  // Only accept the two shapes the UI produces; reject times with offsets.
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?)?$/.test(value)) return null;
  try {
    return Temporal.PlainDateTime.from(value, { overflow: 'reject' });
  } catch {
    return null;
  }
}

function isValidTimeZone(id: string): boolean {
  try {
    Temporal.Now.zonedDateTimeISO(id);
    return true;
  } catch {
    return false;
  }
}

export function validateDraft(input: {
  label?: string | null;
  start?: string | null;
  end?: string | null;
  timeZone?: string | null;
}): ParseResult {
  const label = (input.label ?? '').trim().slice(0, MAX_LABEL);
  const start = input.start ?? '';
  const end = input.end ?? '';
  const from = parseMoment(start);
  const to = parseMoment(end);

  if (!label) return { ok: false, error: 'Give the span a name.' };
  if (!from) return { ok: false, error: 'The start date is not valid.' };
  if (!to) return { ok: false, error: 'The end date is not valid.' };
  if (Temporal.PlainDateTime.compare(from, to) >= 0) {
    return { ok: false, error: 'The end must come after the start.' };
  }
  if (input.timeZone && !isValidTimeZone(input.timeZone)) {
    return { ok: false, error: 'Unknown time zone.' };
  }
  return {
    ok: true,
    draft: input.timeZone ? { label, start, end, timeZone: input.timeZone } : { label, start, end },
  };
}

export function parseSpanParams(params: URLSearchParams): ParseResult | null {
  if (!params.has('from') && !params.has('to')) return null;
  return validateDraft({
    label: params.get('label'),
    start: params.get('from'),
    end: params.get('to'),
    timeZone: params.get('tz'),
  });
}

export function toSpanParams(draft: SpanDraft): URLSearchParams {
  const params = new URLSearchParams({ label: draft.label, from: draft.start, to: draft.end });
  if (draft.timeZone) params.set('tz', draft.timeZone);
  return params;
}

export function draftToSpan(draft: SpanDraft, viewerTimeZone: string): Span {
  const timeZone = draft.timeZone ?? viewerTimeZone;
  const start = Temporal.PlainDateTime.from(draft.start).toZonedDateTime(timeZone);
  const end = Temporal.PlainDateTime.from(draft.end).toZonedDateTime(timeZone);
  return makeSpan(start, end);
}
