import { useState } from 'react';
import { periodSpan, progress, yearCalendar } from '../core';
import { useNow, usePrefersReducedMotion } from '../hooks/useNow';
import { useSettings } from '../settings';
import { Figure } from '../ui/Figure';
import { YearGrid } from '../ui/YearGrid';
import { PeriodRows } from './PeriodRows';
import { ShareDialog } from './ShareDialog';

export function NowView() {
  const { timeZone, settings } = useSettings();
  const reduced = usePrefersReducedMotion();
  // One ten-millionth of a year passes every ~3 s; ticking at 100 ms keeps the
  // last decimal alive without re-rendering more than needed.
  const instant = useNow(reduced ? 1000 : 100);
  const now = instant.toZonedDateTimeISO(timeZone);
  const today = now.toPlainDate();
  const year = progress(periodSpan('year', now), instant);
  const cal = yearCalendar(today);
  const [sharing, setSharing] = useState(false);

  // ZonedDateTime formats in its own zone; passing `timeZone` again throws.
  const dateline = now.toLocaleString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const clock = now.toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit' });

  return (
    <section aria-labelledby="now-title" className="view">
      <p className="eyebrow">
        <span>{dateline}</span>
        <span className="eyebrow__sep">·</span>
        <time className="num">{clock}</time>
        <span className="eyebrow__sep">·</span>
        <span>{timeZone.replace(/_/g, ' ')}</span>
      </p>

      <h1 id="now-title" className="hero">
        <Figure ratio={year.ratio} decimals={reduced ? 4 : 6} />
        <span className="hero__caption">of {cal.year} has passed.</span>
      </h1>

      <YearGrid today={today} weekStart={settings.weekStart} />

      <dl className="stats">
        <div>
          <dt>Day</dt>
          <dd className="num">
            {cal.dayOfYear}
            <span className="muted"> / {cal.daysInYear}</span>
          </dd>
        </div>
        <div>
          <dt>Behind</dt>
          <dd className="num">{cal.daysElapsed}</dd>
        </div>
        <div>
          <dt>Ahead</dt>
          <dd className="num">{cal.daysRemaining}</dd>
        </div>
      </dl>

      <PeriodRows now={now} weekStart={settings.weekStart} />

      <div className="actions">
        <button type="button" className="button" onClick={() => setSharing(true)}>
          Export today as image
        </button>
      </div>

      {sharing && <ShareDialog now={now} weekStart={settings.weekStart} onClose={() => setSharing(false)} />}
    </section>
  );
}
