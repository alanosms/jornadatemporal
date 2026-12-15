import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { WEEKS_PER_YEAR, type LifeInWeeks } from '../core';

const CELL = 8;
const S = 5;
const LEFT = 22;

/** 52 columns × N years. One path per state keeps thousands of cells cheap. */
export function LifeGrid({ life }: { readonly life: LifeInWeeks }) {
  const years = life.totalWeeks / WEEKS_PER_YEAR;
  const width = LEFT + WEEKS_PER_YEAR * CELL;
  const height = years * CELL;
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const { past, future } = useMemo(() => {
    let past = '';
    let future = '';
    for (let i = 0; i < life.totalWeeks; i++) {
      const x = LEFT + (i % WEEKS_PER_YEAR) * CELL + (CELL - S) / 2;
      const y = Math.floor(i / WEEKS_PER_YEAR) * CELL + (CELL - S) / 2;
      const sq = `M${x} ${y}h${S}v${S}h${-S}z`;
      if (i < life.livedWeeks) past += sq;
      else if (i > life.livedWeeks) future += sq;
    }
    return { past, future };
  }, [life.totalWeeks, life.livedWeeks]);

  const nowX = LEFT + (life.livedWeeks % WEEKS_PER_YEAR) * CELL + (CELL - S) / 2;
  const nowY = Math.floor(life.livedWeeks / WEEKS_PER_YEAR) * CELL + (CELL - S) / 2;
  const showNow = life.livedWeeks < life.totalWeeks;

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box) return;
    const x = ((e.clientX - box.left) / box.width) * width - LEFT;
    const y = ((e.clientY - box.top) / box.height) * height;
    const i = Math.floor(y / CELL) * WEEKS_PER_YEAR + Math.floor(x / CELL);
    setHover(x >= 0 && i >= 0 && i < life.totalWeeks ? i : null);
  };

  const shown = hover ?? life.livedWeeks;
  const age = Math.floor(shown / WEEKS_PER_YEAR);
  const week = (shown % WEEKS_PER_YEAR) + 1;
  const delta = shown - life.livedWeeks;

  return (
    <figure className="lifegrid">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Life in weeks: ${life.livedWeeks} of ${life.totalWeeks} weeks lived.`}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHover(null)}
      >
        {Array.from({ length: Math.floor(years / 10) + 1 }, (_, d) => d * 10)
          .filter((y) => y < years)
          .map((y) => (
            <text key={y} x={0} y={y * CELL + CELL - 2} className="lifegrid__age">
              {y}
            </text>
          ))}
        <path d={past} className="cell cell--past" />
        <path d={future} className="cell cell--future" />
        {showNow && <rect x={nowX - 0.75} y={nowY - 0.75} width={S + 1.5} height={S + 1.5} className="cell cell--now" />}
      </svg>
      <figcaption className="readout" aria-live="polite">
        <span>Age {age}</span>
        <span className="readout__sep">·</span>
        <span>Week {week} of 52</span>
        <span className="readout__sep">·</span>
        <span className={delta === 0 ? 'strong' : undefined}>
          {delta === 0 ? 'this week' : delta < 0 ? `${-delta} weeks ago` : `in ${delta} weeks`}
        </span>
      </figcaption>
    </figure>
  );
}
