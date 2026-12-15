import { PERIODS, formatDistance, formatPercent, periodSpan, progress, spellDistance, type Period, type Temporal, type Weekday } from '../core';
import { ProgressLine } from '../ui/ProgressLine';

const LABEL: Record<Period, string> = { day: 'Day', week: 'Week', month: 'Month', year: 'Year' };

interface Props {
  readonly now: Temporal.ZonedDateTime;
  readonly weekStart: Weekday;
}

export function PeriodRows({ now, weekStart }: Props) {
  return (
    <ol className="rows" aria-label="Progress by period">
      {PERIODS.map((period) => {
        const span = periodSpan(period, now, weekStart);
        const p = progress(span, now.toInstant());
        const left = formatDistance(now, span.end);
        const pct = formatPercent(p.ratio, 2);
        return (
          <li key={period} className="row">
            <span className="row__label">{LABEL[period]}</span>
            <ProgressLine ratio={p.ratio} label={LABEL[period]} valueText={`${pct}% elapsed, ${spellDistance(left)} left`} />
            <span className="row__pct num">{pct}%</span>
            <span className="row__left num" aria-hidden="true">
              {left}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
