import type { CSSProperties } from 'react';

interface Props {
  readonly ratio: number;
  /** Accessible name, e.g. "Week". */
  readonly label: string;
  /** Spoken value, e.g. "35.71% elapsed, 4 days 12 hours left". */
  readonly valueText: string;
  readonly muted?: boolean;
}

/** A 2 px hairline with a single accent mark at "now". */
export function ProgressLine({ ratio, label, valueText, muted = false }: Props) {
  const pct = Math.min(Math.max(ratio, 0), 1) * 100;
  return (
    <div
      className={`line${muted ? ' line--muted' : ''}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Number(pct.toFixed(2))}
      aria-valuetext={valueText}
      style={{ '--p': `${pct}%` } as CSSProperties}
    >
      <span className="line__fill" />
      <span className="line__now" />
    </div>
  );
}
