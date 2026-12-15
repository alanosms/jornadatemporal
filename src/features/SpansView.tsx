import { useState, type FormEvent, type ReactNode } from 'react';
import {
  Temporal,
  draftToSpan,
  formatDistance,
  formatPercent,
  parseSpanParams,
  progress,
  spellDistance,
  toSpanParams,
  validateDraft,
  type SpanDraft,
} from '../core';
import { useNow } from '../hooks/useNow';
import { useSettings } from '../settings';
import { useStoredState } from '../storage';
import { href } from '../useRoute';
import { ProgressLine } from '../ui/ProgressLine';

function isDraftList(v: unknown): v is SpanDraft[] {
  return Array.isArray(v) && v.every((d) => validateDraft(d as Partial<SpanDraft>).ok);
}

const sameDraft = (a: SpanDraft, b: SpanDraft) =>
  a.label === b.label && a.start === b.start && a.end === b.end && a.timeZone === b.timeZone;

const shortDate = (iso: string) => {
  const dt = Temporal.PlainDateTime.from(iso);
  const date = dt.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return iso.includes('T') ? `${date}, ${iso.slice(11, 16)}` : date;
};

function SpanItem({ draft, actions }: { draft: SpanDraft; actions: ReactNode }) {
  const { timeZone } = useSettings();
  const instant = useNow(1000);
  const now = instant.toZonedDateTimeISO(draft.timeZone ?? timeZone);
  const span = draftToSpan(draft, timeZone);
  const p = progress(span, instant);
  const pct = formatPercent(p.ratio, 2);

  let status: string;
  if (p.status === 'upcoming') status = `starts in ${formatDistance(now, span.start)}`;
  else if (p.status === 'complete') status = `ended ${formatDistance(span.end, now)} ago`;
  else status = `${formatDistance(now, span.end)} left`;
  const spoken = status.replace(/(\d+(?:y|mo|d|h|m)(?: \d+(?:y|mo|d|h|m))?|<1m)/, (m) => spellDistance(m));

  return (
    <li className="span">
      <div className="span__head">
        <h3 className="span__label">{draft.label}</h3>
        <span className="span__pct num">{pct}%</span>
      </div>
      <ProgressLine ratio={p.ratio} label={draft.label} valueText={`${pct}% elapsed, ${spoken}`} muted={p.status !== 'active'} />
      <div className="span__meta">
        <span className="num">
          {shortDate(draft.start)} → {shortDate(draft.end)}
          {draft.timeZone && <span className="muted"> · {draft.timeZone.replace(/_/g, ' ')}</span>}
        </span>
        <span className={`num${p.status === 'active' ? '' : ' muted'}`}>{status}</span>
      </div>
      <div className="span__actions">{actions}</div>
    </li>
  );
}

function shareUrl(draft: SpanDraft): string {
  return `${window.location.origin}${window.location.pathname}${href('spans', toSpanParams(draft))}`;
}

function CopyLink({ draft }: { draft: SpanDraft }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="link-button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(shareUrl(draft));
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          window.prompt('Copy this link', shareUrl(draft));
        }
      }}
    >
      {copied ? 'Link copied' : 'Copy link'}
    </button>
  );
}

export function SpansView({ params }: { params: URLSearchParams }) {
  const { timeZone } = useSettings();
  const [spans, setSpans] = useStoredState<SpanDraft[]>('jt.spans', [], isDraftList);
  const shared = parseSpanParams(params);
  const today = Temporal.Now.plainDateISO(timeZone);

  const [label, setLabel] = useState('');
  const [start, setStart] = useState(today.toString());
  const [end, setEnd] = useState('');
  const [pin, setPin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateDraft({ label, start, end, timeZone: pin ? timeZone : null });
    if (!result.ok) return setError(result.error);
    setSpans((prev) => [...prev, result.draft]);
    setLabel('');
    setEnd('');
    setError(null);
  };

  const sharedDraft = shared?.ok ? shared.draft : null;
  const alreadySaved = sharedDraft ? spans.some((s) => sameDraft(s, sharedDraft)) : false;

  return (
    <section aria-labelledby="spans-title" className="view">
      <h1 id="spans-title" className="title">
        Spans
      </h1>
      <p className="lede">
        Any stretch of time with a beginning and an end: a trip, a project, a season, a promise. A countdown is just a
        span you are inside of.
      </p>

      {shared && !shared.ok && (
        <p className="notice" role="alert">
          This link could not be opened: {shared.error}
        </p>
      )}

      {sharedDraft && (
        <div className="shared">
          <p className="eyebrow">Shared with you</p>
          <ul className="spans">
            <SpanItem
              draft={sharedDraft}
              actions={
                alreadySaved ? (
                  <span className="muted">Saved</span>
                ) : (
                  <button type="button" className="link-button" onClick={() => setSpans((prev) => [...prev, sharedDraft])}>
                    Save to my spans
                  </button>
                )
              }
            />
          </ul>
        </div>
      )}

      {spans.length > 0 ? (
        <ul className="spans" aria-label="Your spans">
          {spans.map((draft, i) => (
            <SpanItem
              key={`${draft.label}-${draft.start}-${draft.end}-${i}`}
              draft={draft}
              actions={
                <>
                  <CopyLink draft={draft} />
                  <button
                    type="button"
                    className="link-button"
                    aria-label={`Remove ${draft.label}`}
                    onClick={() => setSpans((prev) => prev.filter((_, j) => j !== i))}
                  >
                    Remove
                  </button>
                </>
              }
            />
          ))}
        </ul>
      ) : (
        !sharedDraft && <p className="empty">No spans yet. Add one below — it stays in this browser.</p>
      )}

      <form className="form" onSubmit={submit} noValidate>
        <h2 className="form__title">New span</h2>
        <div className="form__grid">
          <label className="field field--wide">
            <span className="field__label">Name</span>
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Lisbon trip" maxLength={80} required />
          </label>
          <label className="field">
            <span className="field__label">From</span>
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} required />
          </label>
          <label className="field">
            <span className="field__label">To</span>
            <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} required />
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={pin} onChange={(e) => setPin(e.target.checked)} />
          <span>
            Pin to {timeZone.replace(/_/g, ' ')} <span className="muted">— otherwise each viewer reads it in their own zone</span>
          </span>
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="button button--primary">
          Add span
        </button>
      </form>
    </section>
  );
}
