import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Temporal, weekOffset, type Weekday } from '../core';

interface Props {
  readonly today: Temporal.PlainDate;
  readonly weekStart: Weekday;
}

const CELL = 12;
const R = 3.4;
const TOP = 18;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const describe = (d: Temporal.PlainDate, today: Temporal.PlainDate) => {
  const label = d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const diff = today.until(d, { largestUnit: 'days' }).days;
  const rel = diff === 0 ? 'today' : diff < 0 ? `${-diff} ${diff === -1 ? 'day' : 'days'} ago` : `in ${diff} ${diff === 1 ? 'day' : 'days'}`;
  return { label, day: `Day ${d.dayOfYear}`, rel };
};

/**
 * The year as a contribution-style grid: one dot per day, a column per week.
 * Drawn as three SVG paths instead of ~365 elements; pointer and keyboard
 * positions are mapped back to dates arithmetically.
 */
export function YearGrid({ today, weekStart }: Props) {
  const first = today.with({ month: 1, day: 1 });
  const days = today.daysInYear;
  const offset = weekOffset(first, weekStart);
  const cols = Math.ceil((offset + days) / 7);
  const width = cols * CELL;
  const height = TOP + 7 * CELL;

  const [selected, setSelected] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const todayIndex = today.dayOfYear - 1;

  const { past, future, months } = useMemo(() => {
    let past = '';
    let future = '';
    const months: { x: number; label: string }[] = [];
    for (let i = 0; i < days; i++) {
      const pos = offset + i;
      const cx = Math.floor(pos / 7) * CELL + CELL / 2;
      const cy = TOP + (pos % 7) * CELL + CELL / 2;
      const dot = `M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0`;
      if (i < todayIndex) past += dot;
      else if (i > todayIndex) future += dot;
    }
    for (let m = 1; m <= 12; m++) {
      const pos = offset + first.with({ month: m }).dayOfYear - 1;
      months.push({ x: Math.floor(pos / 7) * CELL + 1, label: MONTHS[m - 1] ?? '' });
    }
    return { past, future, months };
  }, [days, offset, todayIndex, first]);

  const center = (i: number) => {
    const pos = offset + i;
    return { cx: Math.floor(pos / 7) * CELL + CELL / 2, cy: TOP + (pos % 7) * CELL + CELL / 2 };
  };
  const t = center(todayIndex);
  const active = selected ?? todayIndex;
  const a = center(active);
  const info = describe(first.add({ days: active }), today);

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * width;
    const y = ((e.clientY - box.top) / box.height) * height - TOP;
    if (y < 0) return setSelected(null);
    const index = Math.floor(x / CELL) * 7 + Math.floor(y / CELL) - offset;
    setSelected(index >= 0 && index < days ? index : null);
  };

  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    const step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1, Home: -Infinity, End: Infinity }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    const next = Math.min(Math.max(active + step, 0), days - 1);
    setSelected(Number.isFinite(next) ? next : step < 0 ? 0 : days - 1);
  };

  return (
    <figure className="yeargrid">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        tabIndex={0}
        aria-label={`${today.year}: ${todayIndex} days behind, ${days - todayIndex - 1} ahead. Use arrow keys to explore.`}
        aria-describedby="yeargrid-readout"
        onPointerMove={onPointerMove}
        onPointerLeave={() => setSelected(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setSelected(null)}
      >
        {months.map((m) => (
          <text key={m.label} x={m.x} y={10} className="yeargrid__month">
            {m.label}
          </text>
        ))}
        <path d={past} className="dot dot--past" />
        <path d={future} className="dot dot--future" />
        <circle cx={t.cx} cy={t.cy} r={R - 1.2} className="dot dot--past" />
        <circle cx={t.cx} cy={t.cy} r={R + 1.4} className="dot dot--today" />
        {selected !== null && <circle cx={a.cx} cy={a.cy} r={R + 2.2} className="dot__focus" />}
      </svg>
      <figcaption id="yeargrid-readout" className="readout" aria-live="polite">
        <span>{info.label}</span>
        <span className="readout__sep">·</span>
        <span>{info.day}</span>
        <span className="readout__sep">·</span>
        <span className={info.rel === 'today' ? 'strong' : undefined}>{info.rel}</span>
      </figcaption>
    </figure>
  );
}
